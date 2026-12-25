import { zipSync } from 'fflate';
import type { EvidenceRecord } from '../../db/schema';
import { computeSha256 } from '../evidence/hash';
import { createEvidenceManifest, type ManifestEvidence, type ManifestFileInput } from '../evidence/manifest';
import { createStandaloneVerifierHtml } from './verifyPage';

export type EvidencePackageInput = {
  evidence: EvidenceRecord[];
  evidenceBytesById: ReadonlyMap<string, Uint8Array>;
  reportPdf: Uint8Array;
  evidencePdf: Uint8Array;
  createdAt: string;
  additionalFiles?: ManifestFileInput[];
  reportDirectory?: string;
};

export type EvidencePackageOutput = {
  zipBytes: Uint8Array;
  zipSha256: string;
  manifestSha256: string;
  chainHead: string;
  fileCount: number;
};

function safeFileName(value: string): string {
  const cleaned = value
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_')
    .replace(/[. ]+$/g, '')
    .trim();
  return cleaned || 'evidence.bin';
}

export async function buildEvidencePackage(input: EvidencePackageInput): Promise<EvidencePackageOutput> {
  const manifestEvidence: ManifestEvidence[] = [];
  const reportDirectory = input.reportDirectory ?? '';
  const files: ManifestFileInput[] = [
    { path: `${reportDirectory}report.pdf`, data: input.reportPdf },
    { path: `${reportDirectory}evidence-list.pdf`, data: input.evidencePdf },
    ...(input.additionalFiles ?? []),
  ];

  for (const record of input.evidence) {
    const bytes = input.evidenceBytesById.get(record.id);
    if (!bytes) throw new Error(`本机找不到证据原文件：${record.originalName}。证据包未生成。`);
    const safeId = record.id.replace(/[^a-zA-Z0-9._-]/g, '_') || 'evidence';
    const path = `evidence/${safeId}-${safeFileName(record.originalName)}`;
    files.push({ path, data: bytes });
    manifestEvidence.push({ ...record, path });
  }

  const { manifest, manifestBytes, manifestSha256 } = await createEvidenceManifest(
    manifestEvidence,
    files,
    input.createdAt,
  );
  const archiveEntries: Record<string, Uint8Array> = Object.fromEntries(
    files.map(({ path, data }) => [path, data]),
  );
  archiveEntries['manifest.json'] = manifestBytes;
  archiveEntries['manifest.sha256'] = new TextEncoder().encode(`${manifestSha256}\n`);
  archiveEntries['verify.html'] = new TextEncoder().encode(createStandaloneVerifierHtml());

  const zipBytes = zipSync(archiveEntries, { level: 0 });
  const zipSha256 = await computeSha256(zipBytes);
  return {
    zipBytes,
    zipSha256,
    manifestSha256,
    chainHead: manifest.chain.head,
    fileCount: files.length,
  };
}
