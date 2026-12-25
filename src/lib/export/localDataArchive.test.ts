import { unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import type { EvidenceRecord } from '../../db/schema';
import type { LocalDataSnapshot } from '../../db/repositories';
import { computeSha256 } from '../evidence/hash';
import { buildLocalDataArchive } from './localDataArchive';

describe('complete local data archive', () => {
  it('includes user records, original evidence, PDFs, manifest, and verifier', async () => {
    const original = new Uint8Array([11, 22, 33]);
    const evidence: EvidenceRecord = {
      id: 'evidence-1',
      categoryId: 'transfer',
      originalName: 'receipt.png',
      mimeType: 'image/png',
      sizeBytes: original.byteLength,
      collectedAt: '2026-12-30T00:00:00.000Z',
      deviceLabel: '',
      method: 'file-picker',
      note: '',
      sha256: await computeSha256(original),
    };
    const snapshot: LocalDataSnapshot = {
      stopLossRecords: [],
      evidenceRecords: [evidence],
      evidenceConsents: [],
      timelineEvents: [],
      transactions: [],
      nextStepRecords: [{ id: 'stop-transfer', completed: true, dueDate: '', updatedAt: '2026-12-30T00:00:00.000Z' }],
      progressRecords: [{
        id: 'primary',
        receiptNumber: 'USER-001',
        acceptingUnit: '',
        contactDate: '',
        statusNote: '',
        followUpNotes: '',
        updatedAt: '2026-12-30T00:00:00.000Z',
      }],
      auditLog: [],
    };

    const output = await buildLocalDataArchive({
      snapshot,
      evidenceBytesById: new Map([[evidence.id, original]]),
      reportPdf: new Uint8Array([1, 2]),
      evidencePdf: new Uint8Array([3, 4]),
      createdAt: '2026-12-30T00:00:00.000Z',
    });

    const entries = unzipSync(output.zipBytes);
    const decoder = new TextDecoder();
    expect(JSON.parse(decoder.decode(entries['records/next-steps.json']))).toEqual(snapshot.nextStepRecords);
    expect(JSON.parse(decoder.decode(entries['records/progress.json']))).toEqual(snapshot.progressRecords);
    expect([...Object.keys(entries)]).toEqual(expect.arrayContaining([
      'report/report.pdf',
      'report/evidence-list.pdf',
      'manifest.json',
      'manifest.sha256',
      'verify.html',
    ]));
    const manifest = JSON.parse(decoder.decode(entries['manifest.json']));
    expect(entries[manifest.evidence[0].path]).toEqual(original);
    expect(manifest.files.map(({ path }: { path: string }) => path)).toEqual(expect.arrayContaining([
      'records/next-steps.json',
      'records/progress.json',
    ]));
  });
});
