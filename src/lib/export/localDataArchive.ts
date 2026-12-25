import type { LocalDataSnapshot } from '../../db/repositories';
import { buildEvidencePackage, type EvidencePackageOutput } from './packageZip';
import type { ManifestFileInput } from '../evidence/manifest';

export type LocalDataArchiveInput = {
  snapshot: LocalDataSnapshot;
  evidenceBytesById: ReadonlyMap<string, Uint8Array>;
  reportPdf: Uint8Array;
  evidencePdf: Uint8Array;
  createdAt: string;
};

const encoder = new TextEncoder();

export async function buildLocalDataArchive(
  input: LocalDataArchiveInput,
): Promise<EvidencePackageOutput> {
  const records: Array<[string, unknown]> = [
    ['stop-loss.json', input.snapshot.stopLossRecords],
    ['evidence-metadata.json', input.snapshot.evidenceRecords],
    ['evidence-consents.json', input.snapshot.evidenceConsents],
    ['timeline-events.json', input.snapshot.timelineEvents],
    ['transactions.json', input.snapshot.transactions],
    ['next-steps.json', input.snapshot.nextStepRecords],
    ['progress.json', input.snapshot.progressRecords],
    ['audit-log.json', input.snapshot.auditLog],
  ];
  const additionalFiles: ManifestFileInput[] = records.map(([name, value]) => ({
    path: `records/${name}`,
    data: encoder.encode(`${JSON.stringify(value, null, 2)}\n`),
  }));
  return buildEvidencePackage({
    evidence: input.snapshot.evidenceRecords,
    evidenceBytesById: input.evidenceBytesById,
    reportPdf: input.reportPdf,
    evidencePdf: input.evidencePdf,
    createdAt: input.createdAt,
    reportDirectory: 'report/',
    additionalFiles,
  });
}
