import { unzipSync } from 'fflate';
import { computeSha256 } from './hash';
import {
  canonicalizeJson,
  CHAIN_FORMULA,
  isSafeArchivePath,
  serializeEvidenceManifest,
  type EvidencePackageManifest,
  type ManifestFile,
  ZERO_HASH,
} from './manifest';

export type FileVerification = {
  path: string;
  valid: boolean;
  expectedSha256: string;
  actualSha256?: string;
  message: string;
};

export type PackageVerification = {
  valid: boolean;
  manifestChecksum: { valid: boolean; expected?: string; actual?: string; message: string };
  chain: { valid: boolean; head?: string; message: string };
  archiveHash: { valid: boolean | null; expected?: string; actual?: string; message: string };
  files: FileVerification[];
  errors: string[];
};

function invalidResult(message: string): PackageVerification {
  return {
    valid: false,
    manifestChecksum: { valid: false, message },
    chain: { valid: false, message },
    archiveHash: { valid: null, message: '未提供独立 ZIP 指纹。' },
    files: [],
    errors: [message],
  };
}

function isManifestFile(value: unknown): value is ManifestFile {
  if (!value || typeof value !== 'object') return false;
  const file = value as Record<string, unknown>;
  return typeof file.path === 'string'
    && typeof file.sizeBytes === 'number'
    && Number.isSafeInteger(file.sizeBytes)
    && file.sizeBytes >= 0
    && typeof file.sha256 === 'string'
    && /^[a-f0-9]{64}$/.test(file.sha256)
    && typeof file.previousHash === 'string'
    && /^[a-f0-9]{64}$/.test(file.previousHash)
    && typeof file.chainHash === 'string'
    && /^[a-f0-9]{64}$/.test(file.chainHash);
}

function isManifestEvidence(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return typeof record.id === 'string'
    && typeof record.path === 'string'
    && typeof record.categoryId === 'string'
    && typeof record.originalName === 'string'
    && typeof record.mimeType === 'string'
    && typeof record.sizeBytes === 'number'
    && Number.isSafeInteger(record.sizeBytes)
    && record.sizeBytes >= 0
    && typeof record.collectedAt === 'string'
    && typeof record.deviceLabel === 'string'
    && (record.method === 'file-picker' || record.method === 'camera')
    && typeof record.note === 'string'
    && typeof record.sha256 === 'string'
    && /^[a-f0-9]{64}$/.test(record.sha256);
}

function isManifest(value: unknown): value is EvidencePackageManifest {
  if (!value || typeof value !== 'object') return false;
  const manifest = value as Record<string, unknown>;
  const chain = manifest.chain as Record<string, unknown> | undefined;
  return manifest.schemaVersion === 1
    && manifest.algorithm === 'SHA-256'
    && typeof manifest.createdAt === 'string'
    && !!chain
    && chain.algorithm === 'SHA-256'
    && chain.formula === CHAIN_FORMULA
    && typeof chain.head === 'string'
    && /^[a-f0-9]{64}$/.test(chain.head)
    && Array.isArray(manifest.evidence)
    && manifest.evidence.every(isManifestEvidence)
    && Array.isArray(manifest.files)
    && manifest.files.every(isManifestFile);
}

export async function verifyPackageEntries(
  entries: Record<string, Uint8Array>,
  expectedZipSha256?: string,
  zipBytes?: Uint8Array,
): Promise<PackageVerification> {
  const manifestBytes = entries['manifest.json'];
  const checksumBytes = entries['manifest.sha256'];
  if (!manifestBytes || !checksumBytes) return invalidResult('证据包缺少 manifest.json 或 manifest.sha256。');

  const errors: string[] = [];
  let manifestChecksum: PackageVerification['manifestChecksum'];
  let manifest: EvidencePackageManifest | undefined;
  try {
    const manifestText = new TextDecoder('utf-8', { fatal: true }).decode(manifestBytes);
    const parsed: unknown = JSON.parse(manifestText);
    if (!isManifest(parsed)) throw new Error('manifest.json 结构无效。');
    manifest = parsed;

    const canonicalBytes = serializeEvidenceManifest(manifest);
    const canonicalText = new TextDecoder().decode(canonicalBytes);
    const actual = await computeSha256(manifestBytes);
    const expected = new TextDecoder().decode(checksumBytes).trim().toLowerCase();
    const canonical = manifestText === canonicalText;
    const valid = canonical && /^[a-f0-9]{64}$/.test(expected) && expected === actual;
    manifestChecksum = {
      valid,
      expected,
      actual,
      message: valid ? '清单格式与 SHA-256 校验值一致。' : '清单格式或 SHA-256 校验值不一致。',
    };
    if (!valid) errors.push(manifestChecksum.message);
  } catch (error) {
    return invalidResult(error instanceof Error ? error.message : '无法读取证据包清单。');
  }

  const files: FileVerification[] = [];
  let chainValid = true;
  let previousHash = ZERO_HASH;
  const listedPaths = new Set<string>();

  for (const file of manifest.files) {
    if (!isSafeArchivePath(file.path) || listedPaths.has(file.path.toLocaleLowerCase('en-US'))) {
      chainValid = false;
      errors.push(`清单文件路径无效或重复：${file.path}`);
      continue;
    }
    listedPaths.add(file.path.toLocaleLowerCase('en-US'));

    const data = entries[file.path];
    let actualSha256: string | undefined;
    if (data) actualSha256 = await computeSha256(data);
    const chainInput = { path: file.path, sizeBytes: file.sizeBytes, sha256: file.sha256 };
    const expectedChainHash = await computeSha256(
      new TextEncoder().encode(`${previousHash}\n${canonicalizeJson(chainInput)}`),
    );
    const chainEntryValid = file.previousHash === previousHash && file.chainHash === expectedChainHash;
    if (!chainEntryValid) chainValid = false;
    const contentValid = !!data && data.byteLength === file.sizeBytes && actualSha256 === file.sha256;
    files.push({
      path: file.path,
      valid: contentValid && chainEntryValid,
      expectedSha256: file.sha256,
      actualSha256,
      message: !data
        ? 'ZIP 中缺少该文件。'
        : !contentValid
          ? '文件大小或 SHA-256 不一致。'
          : !chainEntryValid
            ? '哈希链条目不一致。'
            : 'SHA-256 与哈希链一致。',
    });
    if (!contentValid) errors.push(`${file.path} 文件校验失败。`);
    if (!chainEntryValid) errors.push(`${file.path} 哈希链校验失败。`);
    previousHash = file.chainHash;
  }

  const actualPaths = Object.keys(entries)
    .filter((path) => !['manifest.json', 'manifest.sha256', 'verify.html'].includes(path))
    .map((path) => path.toLocaleLowerCase('en-US'))
    .sort();
  const expectedPaths = [...listedPaths].sort();
  const pathsMatch = actualPaths.length === expectedPaths.length
    && actualPaths.every((path, index) => path === expectedPaths[index]);
  if (!pathsMatch) errors.push('ZIP 中的文件集合与 manifest.json 不一致。');
  const chainHeadValid = manifest.chain.head === previousHash;
  if (!chainHeadValid) errors.push('哈希链头与 manifest.json 不一致。');
  chainValid = chainValid && chainHeadValid && pathsMatch;

  for (const item of manifest.evidence) {
    const evidence = item as unknown as { path?: unknown; sha256?: unknown };
    if (
      typeof evidence.path !== 'string'
      || typeof evidence.sha256 !== 'string'
      || !manifest.files.some((file) => file.path === evidence.path && file.sha256 === evidence.sha256)
    ) {
      chainValid = false;
      errors.push('证据元数据未与对应文件摘要关联。');
    }
  }

  let archiveHash: PackageVerification['archiveHash'] = {
    valid: null,
    message: '未提供独立 ZIP 指纹；包内一致性不能证明整个 ZIP 未被整体改写。',
  };
  if (expectedZipSha256 !== undefined && expectedZipSha256.trim()) {
    const expected = expectedZipSha256.trim().toLowerCase();
    if (!/^[a-f0-9]{64}$/.test(expected)) {
      archiveHash = { valid: false, expected, message: '独立 ZIP SHA-256 格式无效。' };
    } else if (!zipBytes) {
      archiveHash = { valid: false, expected, message: '未提供 ZIP 原始字节，无法校验独立指纹。' };
    } else {
      const actual = await computeSha256(zipBytes);
      const valid = expected === actual;
      archiveHash = {
        valid,
        expected,
        actual,
        message: valid ? 'ZIP SHA-256 与独立保存的指纹一致。' : 'ZIP SHA-256 与独立保存的指纹不一致。',
      };
      if (!valid) errors.push(archiveHash.message);
    }
  } else {
    errors.push(archiveHash.message);
  }

  const allFilesValid = files.length === manifest.files.length && files.every(({ valid }) => valid);
  const valid = manifestChecksum.valid
    && chainValid
    && allFilesValid
    && pathsMatch
    && archiveHash.valid === true;

  return {
    valid,
    manifestChecksum,
    chain: {
      valid: chainValid,
      head: manifest.chain.head,
      message: chainValid ? '顺序哈希链一致。' : '顺序哈希链或文件集合不一致。',
    },
    archiveHash,
    files,
    errors,
  };
}

export async function verifyZipBytes(
  zipBytes: Uint8Array,
  expectedZipSha256?: string,
): Promise<PackageVerification> {
  try {
    const entries = unzipSync(zipBytes);
    return await verifyPackageEntries(entries, expectedZipSha256, zipBytes);
  } catch (error) {
    return invalidResult(error instanceof Error ? `无法读取 ZIP：${error.message}` : '无法读取 ZIP。');
  }
}
