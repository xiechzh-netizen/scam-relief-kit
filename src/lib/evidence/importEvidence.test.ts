import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { getEvidenceFile, getEvidenceRecords, setEvidenceConsent } from '../../db/repositories';
import { db } from '../../db/schema';
import { computeSha256 } from './hash';
import { importEvidence } from './importEvidence';

function createFile(content: string, name: string): File {
  const file = new File([content], name, { type: 'text/plain' });
  Object.defineProperty(file, 'arrayBuffer', {
    value: async () => new TextEncoder().encode(content).buffer,
  });
  return file;
}

describe('importEvidence', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  afterAll(async () => {
    await db.delete();
  });

  it('requires category consent and does not persist when hashing fails', async () => {
    const file = createFile('evidence', 'chat.txt');
    await expect(importEvidence(file, { categoryId: 'chat', method: 'file-picker' }))
      .rejects.toThrow('未获得此类证据');
    expect(await getEvidenceRecords()).toHaveLength(0);

    await setEvidenceConsent('chat', true);
    const digestSpy = vi.spyOn(globalThis.crypto.subtle, 'digest').mockRejectedValue(new Error('hash failed'));
    await expect(importEvidence(file, { categoryId: 'chat', method: 'file-picker' }))
      .rejects.toThrow('hash failed');
    expect(await getEvidenceRecords()).toHaveLength(0);
    digestSpy.mockRestore();
  });

  it('stores the original file and digest locally, and detects same-content duplicates', async () => {
    await setEvidenceConsent('transfer', true);
    const file = createFile('transfer proof', 'receipt.txt');
    const details = { categoryId: 'transfer' as const, method: 'file-picker' as const, note: 'bank receipt' };

    const first = await importEvidence(file, details);
    expect(first.kind).toBe('stored');
    expect(first.sha256).toMatch(/^[a-f0-9]{64}$/);

    const records = await getEvidenceRecords();
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      id: first.id,
      originalName: 'receipt.txt',
      mimeType: 'text/plain',
      sizeBytes: file.size,
      categoryId: 'transfer',
      method: 'file-picker',
      note: 'bank receipt',
      sha256: first.sha256,
    });
    expect(records[0].collectedAt).toMatch(/Z$/);
    const savedBytes = await getEvidenceFile(first.id);
    expect(savedBytes).toBeDefined();
    if (!savedBytes) throw new Error('expected the original evidence bytes to be stored');
    expect(savedBytes.byteLength).toBe(file.size);
    expect(new TextDecoder().decode(savedBytes)).toBe('transfer proof');
    expect(await computeSha256(savedBytes)).toBe(first.sha256);

    const duplicate = await importEvidence(
      createFile('transfer proof', 'renamed.txt'),
      details,
    );
    expect(duplicate).toEqual({ kind: 'duplicate', id: first.id, sha256: first.sha256 });
    expect(await getEvidenceRecords()).toHaveLength(1);
  });
});
