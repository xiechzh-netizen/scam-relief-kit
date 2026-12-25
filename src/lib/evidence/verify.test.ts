import { zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { computeSha256 } from './hash';
import { createEvidenceManifest } from './manifest';
import { verifyPackageEntries } from './verify';

const encoder = new TextEncoder();

async function createEntries(reportText = 'report') {
  const files = [
    { path: 'report.pdf', data: encoder.encode(reportText) },
    { path: 'evidence-list.pdf', data: encoder.encode('evidence list') },
  ];
  const { manifestBytes, manifestSha256 } = await createEvidenceManifest(
    [],
    files,
    '2026-12-25T00:00:00.000Z',
  );

  return {
    ...Object.fromEntries(files.map(({ path, data }) => [path, data])),
    'manifest.json': manifestBytes,
    'manifest.sha256': encoder.encode(`${manifestSha256}\n`),
    'verify.html': encoder.encode('<!doctype html><p>offline verifier</p>'),
  };
}

async function packageBytes(entries: Record<string, Uint8Array>) {
  return zipSync(entries, { level: 0 });
}

describe('evidence package verification', () => {
  it('accepts an untouched package and reports its files', async () => {
    const entries = await createEntries();
    const zipBytes = await packageBytes(entries);
    const zipSha256 = await computeSha256(zipBytes);

    const result = await verifyPackageEntries(entries, zipSha256, zipBytes);

    expect(result.valid).toBe(true);
    expect(result.archiveHash.valid).toBe(true);
    expect(result.files.every(({ valid }) => valid)).toBe(true);
  });

  it('does not report a complete pass without the separately retained ZIP fingerprint', async () => {
    const entries = await createEntries();

    const result = await verifyPackageEntries(entries);

    expect(result.manifestChecksum.valid).toBe(true);
    expect(result.chain.valid).toBe(true);
    expect(result.archiveHash.valid).toBeNull();
    expect(result.valid).toBe(false);
  });

  it('rejects changed evidence bytes and a changed manifest checksum', async () => {
    const original = await createEntries();
    const changedEvidence = {
      ...original,
      'report.pdf': encoder.encode('changed report'),
    };
    const evidenceResult = await verifyPackageEntries(changedEvidence);
    expect(evidenceResult.valid).toBe(false);
    expect(evidenceResult.files.find(({ path }) => path === 'report.pdf')?.valid).toBe(false);

    const changedChecksum = {
      ...original,
      'manifest.sha256': encoder.encode(`${'0'.repeat(64)}\n`),
    };
    const checksumResult = await verifyPackageEntries(changedChecksum);
    expect(checksumResult.valid).toBe(false);
    expect(checksumResult.manifestChecksum.valid).toBe(false);

    const changedManifest = {
      ...original,
      'manifest.json': encoder.encode(`${new TextDecoder().decode(original['manifest.json'])} `),
    };
    const manifestResult = await verifyPackageEntries(changedManifest);
    expect(manifestResult.valid).toBe(false);
    expect(manifestResult.manifestChecksum.valid).toBe(false);
  });

  it('rejects a rewritten but internally consistent manifest against the detached ZIP hash', async () => {
    const original = await createEntries();
    const originalZip = await packageBytes(original);
    const originalZipHash = await computeSha256(originalZip);
    const rewritten = await createEntries('report');
    const parsedManifest = JSON.parse(new TextDecoder().decode(rewritten['manifest.json'])) as {
      createdAt: string;
    };
    parsedManifest.createdAt = '2026-12-26T00:00:00.000Z';
    const manifestBytes = encoder.encode(`${JSON.stringify(parsedManifest)}\n`);
    const manifestSha256 = await computeSha256(manifestBytes);
    const rewrittenEntries = {
      ...rewritten,
      'manifest.json': manifestBytes,
      'manifest.sha256': encoder.encode(`${manifestSha256}\n`),
    };
    const rewrittenZip = await packageBytes(rewrittenEntries);

    const result = await verifyPackageEntries(rewrittenEntries, originalZipHash, rewrittenZip);

    expect(result.manifestChecksum.valid).toBe(true);
    expect(result.archiveHash.valid).toBe(false);
    expect(result.valid).toBe(false);
  });
});
