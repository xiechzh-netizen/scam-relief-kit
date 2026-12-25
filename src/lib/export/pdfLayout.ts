import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, rgb, type PDFFont, type PDFPage } from 'pdf-lib';

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 48;
const FOOTER_HEIGHT = 42;

export async function createChinesePdf(fontBytes: Uint8Array): Promise<{ document: PDFDocument; font: PDFFont }> {
  const document = await PDFDocument.create();
  document.registerFontkit(fontkit);
  const font = await document.embedFont(fontBytes, { subset: true });
  document.setProducer('反诈紧急包 · 本机生成');
  document.setCreator('反诈紧急包');
  return { document, font };
}

export class PdfTextWriter {
  readonly font: PDFFont;
  private page: PDFPage;
  private y = PAGE_HEIGHT - MARGIN;

  constructor(private readonly document: PDFDocument, font: PDFFont) {
    this.font = font;
    this.page = this.newPage();
  }

  heading(text: string, size = 16): void {
    const lineHeight = size * 1.5;
    const lines = this.wrap(text.replace(/[\r\n]+/g, ' '), size, PAGE_WIDTH - MARGIN * 2);
    for (const line of lines) {
      this.ensureSpace(lineHeight);
      this.page.drawText(line, {
        x: MARGIN,
        y: this.y - size,
        size,
        font: this.font,
        color: rgb(0.09, 0.23, 0.17),
      });
      this.y -= lineHeight;
    }
    this.y -= size * 0.3;
  }

  paragraph(text: string, size = 10, color = rgb(0.18, 0.24, 0.2)): void {
    const maxWidth = PAGE_WIDTH - MARGIN * 2;
    const lineHeight = size * 1.65;
    const paragraphs = text.replace(/\r/g, '').split('\n');

    for (const paragraph of paragraphs) {
      const lines = this.wrap(paragraph, size, maxWidth);
      if (lines.length === 0) {
        this.ensureSpace(lineHeight);
        this.y -= lineHeight;
        continue;
      }
      for (const line of lines) {
        this.ensureSpace(lineHeight);
        this.page.drawText(line, {
          x: MARGIN,
          y: this.y - size,
          size,
          font: this.font,
          color,
        });
        this.y -= lineHeight;
      }
    }
    this.y -= size * 0.45;
  }

  addDisclaimerToPages(text: string): void {
    for (const page of this.document.getPages()) {
      page.drawText(text, {
        x: MARGIN,
        y: 25,
        size: 7,
        font: this.font,
        color: rgb(0.35, 0.4, 0.36),
        maxWidth: PAGE_WIDTH - MARGIN * 2,
      });
    }
  }

  private ensureSpace(height: number): void {
    if (this.y - height < FOOTER_HEIGHT) {
      this.page = this.newPage();
      this.y = PAGE_HEIGHT - MARGIN;
    }
  }

  private newPage(): PDFPage {
    return this.document.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  }

  private wrap(text: string, size: number, maxWidth: number): string[] {
    if (!text) return [];
    const lines: string[] = [];
    let line = '';
    for (const character of Array.from(text)) {
      const candidate = line + character;
      if (line && this.font.widthOfTextAtSize(candidate, size) > maxWidth) {
        lines.push(line);
        line = character;
      } else {
        line = candidate;
      }
    }
    if (line) lines.push(line);
    return lines;
  }
}
