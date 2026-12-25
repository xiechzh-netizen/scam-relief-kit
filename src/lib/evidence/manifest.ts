import type { EvidenceRecord } from '../../db/schema';
import { computeSha256 } from './hash';

const ZERO_HASH = '0'.repeat(64);
const CHAIN_FORMULA = 'SHA-256(UTF-8(previousHash + LF + canonical({path,sizeBytes,sha256})))';

export type ManifestEvidence = Omit<EvidenceRecord, 'id'> & {
  id: string;
  path: string;
};

export type ManifestFileInput = {
  path: string;
  data: Uint8Array;
};

export type ManifestFile = {
  path: string;
  sizeBytes: number;
  sha256: string;
  previousHash: string;
  chainHash: string;
};

export type EvidencePackageManifest = {
  schemaVersion: 1;
  algorithm: 'SHA-256';
  createdAt: string;
  chain: {
    algorithm: 'SHA-256';
    formula: typeof CHAIN_FORMULA;
    head: string;
  };
  evidence: ManifestEvidence[];
  files: ManifestFile[];
};

export function canonicalizeJson(value: unknown): string {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') {
    return JSON.stringify(value);
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('清单包含无效数字。');
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalizeJson(item)).join(',')}]`;
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value)
      .filter(([, entry]) => entry !== undefined)
      .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0);
    return `{${entries.map(([key, entry]) => `${JSON.stringify(key)}:${canonicalizeJson(entry)}`).join(',')}}`;
  }
  throw new Error('清单包含无法序列化的数据。');
}

export function serializeEvidenceManifest(manifest: EvidencePackageManifest): Uint8Array {
  return new TextEncoder().encode(`${canonicalizeJson(manifest)}\n`);
}

export function isSafeArchivePath(path: string): boolean {
  if (!path || path.startsWith('/') || path.includes('\\') || /[\u0000-\u001f]/.test(path)) return false;
  return path.split('/').every((part) => part !== '' && part !== '.' && part !== '..');
}

export async function createEvidenceManifest(
  evidence: ManifestEvidence[],
  files: ManifestFileInput[],
  createdAt: string,
): Promise<{ manifest: EvidencePackageManifest; manifestBytes: Uint8Array; manifestSha256: string }> {
  const paths = new Set<string>();
  for (const file of files) {
    if (!isSafeArchivePath(file.path)) throw new Error(`清单文件路径无效：${file.path}`);
    const collisionKey = file.path.toLocaleLowerCase('en-US');
    if (paths.has(collisionKey)) throw new Error(`清单中存在重复文件路径：${file.path}`);
    paths.add(collisionKey);
  }

  const evidenceByPath = new Map(evidence.map((record) => [record.path, record]));
  if (evidenceByPath.size !== evidence.length) throw new Error('清单中存在重复证据路径。');

  const sortedInputs = [...files].sort((left, right) => (
    left.path < right.path ? -1 : left.path > right.path ? 1 : 0
  ));
  const manifestFiles: ManifestFile[] = [];
  let previousHash = ZERO_HASH;

  for (const file of sortedInputs) {
    const sha256 = await computeSha256(file.data);
    const evidenceRecord = evidenceByPath.get(file.path);
    if (evidenceRecord && (evidenceRecord.sizeBytes !== file.data.byteLength || evidenceRecord.sha256 !== sha256)) {
      throw new Error(`证据元数据与原始文件不一致：${file.path}`);
    }
    const chainInput = { path: file.path, sizeBytes: file.data.byteLength, sha256 };
    const chainHash = await computeSha256(
      new TextEncoder().encode(`${previousHash}\n${canonicalizeJson(chainInput)}`),
    );
    manifestFiles.push({ ...chainInput, previousHash, chainHash });
    previousHash = chainHash;
  }

  for (const record of evidence) {
    if (!isSafeArchivePath(record.path) || !manifestFiles.some(({ path }) => path === record.path)) {
      throw new Error(`清单证据缺少对应原始文件：${record.path}`);
    }
  }

  const manifest: EvidencePackageManifest = {
    schemaVersion: 1,
    algorithm: 'SHA-256',
    createdAt,
    chain: {
      algorithm: 'SHA-256',
      formula: CHAIN_FORMULA,
      head: previousHash,
    },
    evidence: [...evidence].sort((left, right) => (
      left.path < right.path ? -1 : left.path > right.path ? 1 : 0
    )),
    files: manifestFiles,
  };
  const manifestBytes = serializeEvidenceManifest(manifest);
  const manifestSha256 = await computeSha256(manifestBytes);
  return { manifest, manifestBytes, manifestSha256 };
}

export { CHAIN_FORMULA, ZERO_HASH };
