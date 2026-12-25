import { evidenceCategories } from '../../data/evidenceCategories';
import type { EvidenceRecord } from '../../db/schema';
import { createChinesePdf, PdfTextWriter } from './pdfLayout';

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : `${date.toISOString().replace('T', ' ').slice(0, 19)} UTC`;
}

export async function buildEvidencePdf(
  evidence: EvidenceRecord[],
  generatedAt: string,
  fontBytes: Uint8Array,
): Promise<Uint8Array> {
  const { document, font } = await createChinesePdf(fontBytes);
  const writer = new PdfTextWriter(document, font);
  writer.heading('证据清单（本人整理）', 20);
  writer.paragraph(`生成时间：${formatDate(generatedAt)}`);
  writer.paragraph('以下仅列出本人导入本机的材料信息；不代表来源真实性或司法鉴定结论。');

  if (evidence.length === 0) {
    writer.paragraph('暂无已导入的证据记录。');
  } else {
    const categoryLabels = new Map(evidenceCategories.map(({ id, label }) => [id, label]));
    const sortedEvidence = [...evidence].sort((a, b) => a.collectedAt.localeCompare(b.collectedAt));
    for (const [index, record] of sortedEvidence.entries()) {
      writer.heading(`${index + 1}. ${record.originalName}`, 12);
      writer.paragraph(`记录编号：${record.id}`);
      writer.paragraph(`材料类别：${categoryLabels.get(record.categoryId) ?? record.categoryId}`);
      writer.paragraph(`采集方式：${record.method === 'camera' ? '相机' : '文件选择'}`);
      writer.paragraph(`采集时间（UTC）：${formatDate(record.collectedAt)}`);
      writer.paragraph(`文件大小：${record.sizeBytes} 字节；MIME：${record.mimeType}`);
      if (record.deviceLabel) writer.paragraph(`设备标记（本人填写）：${record.deviceLabel}`);
      if (record.note) writer.paragraph(`备注（本人填写）：${record.note}`);
      writer.paragraph(`SHA-256：${record.sha256}`);
    }
  }

  writer.addDisclaimerToPages(
    '仅供本人整理材料使用；摘要校验不证明来源真实性，也不构成司法鉴定。',
  );
  return document.save({ useObjectStreams: false });
}
