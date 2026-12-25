import { describe, expect, it } from 'vitest';
import { createStandaloneVerifierHtml } from './verifyPage';

describe('standalone verifier page', () => {
  it('contains its ZIP reader and verifier without remote dependencies', () => {
    const html = createStandaloneVerifierHtml();

    expect(html).toContain('Decompression is not needed for this stored ZIP');
    expect(html).toContain('crypto.subtle.digest');
    expect(html).toContain('manifest.sha256');
    expect(html).not.toMatch(/<(script|link)[^>]+(?:src|href)=["']https?:/i);
  });
});
