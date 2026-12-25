import { readFile } from 'node:fs/promises';
import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { buildEvidencePdf } from './evidencePdf';
import { buildReportPdf } from './reportPdf';

function latin1(bytes: Uint8Array): string {
  let output = '';
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    output += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  }
  return output;
}

describe('Chinese PDF export', () => {
  it('embeds a Unicode font in both report PDFs and produces readable PDF documents', async () => {
    const font = new Uint8Array(await readFile(
      'src/assets/fonts/SourceHanSansCN-Regular.otf',
    ));
    const report = await buildReportPdf({
      generatedAt: '2026-12-25T00:00:00.000Z',
      personName: '本人填写',
      events: [],
      transactions: [],
      evidence: [],
      completedStopLossSteps: [],
    }, font);
    const evidence = await buildEvidencePdf([], '2026-12-25T00:00:00.000Z', font);

    for (const bytes of [report, evidence]) {
      const source = latin1(bytes);
      expect(source.startsWith('%PDF-')).toBe(true);
      expect(source).toContain('/Subtype /Type0');
      expect(source).toContain('/FontFile3');
      expect(source).toContain('/ToUnicode');
      expect((await PDFDocument.load(bytes)).getPageCount()).toBeGreaterThan(0);
    }
  });
});
