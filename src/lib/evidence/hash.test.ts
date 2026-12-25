import { describe, expect, it } from 'vitest';
import { computeSha256 } from './hash';

describe('computeSha256', () => {
  it('returns the standard SHA-256 digest as lowercase hexadecimal', async () => {
    const digest = await computeSha256(new ArrayBuffer(0));
    expect(digest).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(digest).toMatch(/^[a-f0-9]{64}$/);
  });
});
