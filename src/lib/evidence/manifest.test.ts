import { describe, expect, it } from 'vitest';
import { createEvidenceManifest, type ManifestEvidence } from './manifest';

const evidence: ManifestEvidence[] = [{
  id: 'evidence-1',
  categoryId: 'chat',
  originalName: '聊天记录.txt',
  mimeType: 'text/plain',
  sizeBytes: 4,
  collectedAt: '2026-12-25T00:00:00.000Z',
  deviceLabel: '',
  method: 'file-picker',
  note: '',
  sha256: '3a6eb0790f39ac87c94f3856b2dd2c5d110e6811602261a9a923d3bb23adc8b7',
  path: 'evidence/evidence-1-chat.txt',
}];

describe('evidence manifest', () => {
  it('creates the same sorted hash chain for the same files', async () => {
    const files = [
      { path: 'report.pdf', data: new TextEncoder().encode('report') },
      { path: evidence[0].path, data: new TextEncoder().encode('data') },
    ];

    const first = await createEvidenceManifest(evidence, files, '2026-12-25T00:00:00.000Z');
    const reversed = await createEvidenceManifest(evidence, [...files].reverse(), '2026-12-25T00:00:00.000Z');

    expect(first.manifestBytes).toEqual(reversed.manifestBytes);
    expect(first.manifestSha256).toBe(reversed.manifestSha256);
    expect(first.manifest.files.map(({ path }) => path)).toEqual([
      'evidence/evidence-1-chat.txt',
      'report.pdf',
    ]);
    expect(first.manifest.chain.head).toBe(first.manifest.files.at(-1)?.chainHash);
  });

  it('rejects duplicate and unsafe archive paths', async () => {
    const data = new TextEncoder().encode('data');

    await expect(createEvidenceManifest([], [
      { path: 'report.pdf', data },
      { path: 'report.pdf', data },
    ], '2026-12-25T00:00:00.000Z')).rejects.toThrow('重复');

    await expect(createEvidenceManifest([], [
      { path: '../outside.txt', data },
    ], '2026-12-25T00:00:00.000Z')).rejects.toThrow('路径');
  });
});
