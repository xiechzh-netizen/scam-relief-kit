import type { EvidenceCategoryId } from '../../data/evidenceCategories';
import { getEvidenceConsent, persistEvidence } from '../../db/repositories';
import type { EvidenceRecord } from '../../db/schema';
import { computeSha256 } from './hash';

export type EvidenceImportDetails = {
  categoryId: EvidenceCategoryId;
  deviceLabel?: string;
  method: EvidenceRecord['method'];
  note?: string;
};

export async function importEvidence(
  file: File,
  details: EvidenceImportDetails,
): Promise<{ kind: 'stored'; id: string; sha256: string } | { kind: 'duplicate'; id: string; sha256: string }> {
  const consent = await getEvidenceConsent(details.categoryId);
  if (!consent?.granted) {
    throw new Error('未获得此类证据的本机采集授权；文件未保存。');
  }

  const bytes = await file.arrayBuffer();
  const sha256 = await computeSha256(bytes);
  const collectedAt = new Date().toISOString();
  const mimeType = file.type || 'application/octet-stream';
  const evidence: EvidenceRecord = {
    id: globalThis.crypto.randomUUID(),
    categoryId: details.categoryId,
    originalName: file.name,
    mimeType,
    sizeBytes: file.size,
    collectedAt,
    deviceLabel: details.deviceLabel?.trim() ?? '',
    method: details.method,
    note: details.note?.trim() ?? '',
    sha256,
  };

  const result = await persistEvidence(evidence, bytes);

  return { ...result, sha256 };
}
