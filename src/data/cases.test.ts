import { describe, expect, it } from 'vitest';
import { filterVerifiedCases, publicCases } from './cases';

describe('public case source requirements', () => {
  it('does not publish a case without complete source and verification metadata', () => {
    expect(filterVerifiedCases([
      { title: '未核实案例', summary: '缺少来源，不应展示。' },
      {
        title: '来源不足的案例',
        summary: '只有一个链接。',
        sourceUrl: 'https://example.invalid/case',
      },
    ])).toEqual([]);
    expect(publicCases).toEqual([]);
  });
});
