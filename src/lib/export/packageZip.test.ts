import { unzipSync, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import type { EvidenceRecord } from '../../db/schema';
import { computeSha256 } from '../evidence/hash';
import { buildEvidencePackage } from './packageZip';
import { verifyZipBytes } from '../evidence/verify';

describe('evidence ZIP export', () => {
  it('includes both PDFs, original evidence, manifest, checksum, and offline verifier', async () => {
    const evidenceBytes = new TextEncoder().encode('原始材料');
    const record: EvidenceRecord = {
      id: 'evidence-1',
      categoryId: 'chat',
      originalName: '聊天记录.txt',
      mimeType: 'text/plain',
      sizeBytes: evidenceBytes.byteLength,
      collectedAt: '2026-12-25T00:00:00.000Z',
      deviceLabel: '',
      method: 'file-picker',
      note: '',
      sha256: await computeSha256(evidenceBytes),
    };
    const output = await buildEvidencePackage({
      evidence: [record],
      evidenceBytesById: new Map([[record.id, evidenceBytes]]),
      reportPdf: new Uint8Array([1, 2, 3]),
      evidencePdf: new Uint8Array([4, 5, 6]),
      createdAt: '2026-12-25T00:00:00.000Z',
    });
    const entries = unzipSync(output.zipBytes);

    expect(Object.keys(entries)).toContain('report.pdf');
    expect(Object.keys(entries)).toContain('evidence-list.pdf');
    expect(Object.keys(entries)).toContain('manifest.json');
    expect(Object.keys(entries)).toContain('manifest.sha256');
    expect(Object.keys(entries)).toContain('verify.html');
    expect(Object.keys(entries).some((path) => path.startsWith('evidence/'))).toBe(true);
    expect(await verifyZipBytes(output.zipBytes, output.zipSha256)).toMatchObject({
      valid: true,
      archiveHash: { valid: true },
    });
  });

  it('rejects evidence bytes that do not match the stored digest', async () => {
    const original = new TextEncoder().encode('original');
    const record: EvidenceRecord = {
      id: 'evidence-2',
      categoryId: 'other',
      originalName: '原文件.txt',
      mimeType: 'text/plain',
      sizeBytes: original.byteLength,
      collectedAt: '2026-12-25T00:00:00.000Z',
      deviceLabel: '',
      method: 'file-picker',
      note: '',
      sha256: await computeSha256(original),
    };

    await expect(buildEvidencePackage({
      evidence: [record],
      evidenceBytesById: new Map([[record.id, new TextEncoder().encode('changed!')]]),
      reportPdf: new Uint8Array(),
      evidencePdf: new Uint8Array(),
      createdAt: '2026-12-25T00:00:00.000Z',
    })).rejects.toThrow('元数据与原始文件不一致');
  });

  it('rejects tampered evidence after re-zipping', async () => {
    const source = new TextEncoder().encode('source');
    const record: EvidenceRecord = {
      id: 'evidence-3',
      categoryId: 'email',
      originalName: '原件.eml',
      mimeType: 'message/rfc822',
      sizeBytes: source.byteLength,
      collectedAt: '2026-12-25T00:00:00.000Z',
      deviceLabel: '',
      method: 'file-picker',
      note: '',
      sha256: await computeSha256(source),
    };
    const output = await buildEvidencePackage({
      evidence: [record],
      evidenceBytesById: new Map([[record.id, source]]),
      reportPdf: new Uint8Array([1]),
      evidencePdf: new Uint8Array([2]),
      createdAt: '2026-12-25T00:00:00.000Z',
    });
    const entries = unzipSync(output.zipBytes);
    const originalPath = Object.keys(entries).find((path) => path.startsWith('evidence/'));
    if (!originalPath) throw new Error('Test package did not contain evidence.');
    entries[originalPath] = new TextEncoder().encode('tamper');

    const result = await verifyZipBytes(zipSync(entries, { level: 0 }));
    expect(result.valid).toBe(false);
    expect(result.files.find(({ path }) => path === originalPath)?.valid).toBe(false);
  });
});
