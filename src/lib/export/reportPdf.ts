import type { EvidenceRecord, TimelineEventRecord, TransactionRecord } from '../../db/schema';
import { formatYuan, summarizeTransactions } from '../../features/timeline/transactionUtils';
import { createChinesePdf, PdfTextWriter } from './pdfLayout';

export type ReportPdfInput = {
  generatedAt: string;
  personName?: string;
  contactPhone?: string;
  policeUnit?: string;
  incidentSummary?: string;
  events: TimelineEventRecord[];
  transactions: TransactionRecord[];
  evidence: EvidenceRecord[];
  completedStopLossSteps: string[];
};

const stopLossLabels: Record<string, string> = {
  police: '联系警方',
  bank: '联系银行或支付平台',
  account: '保护账户和设备',
};

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : `${date.toISOString().replace('T', ' ').slice(0, 19)} UTC`;
}

export async function buildReportPdf(input: ReportPdfInput, fontBytes: Uint8Array): Promise<Uint8Array> {
  const { document, font } = await createChinesePdf(fontBytes);
  const writer = new PdfTextWriter(document, font);
  const summary = summarizeTransactions(input.transactions);

  writer.heading('报案陈述（本人整理）', 20);
  writer.paragraph(`生成时间：${formatDate(input.generatedAt)}`);
  writer.paragraph('以下内容由本人填写或依据本机记录整理，未经本工具独立核实。请核对后再提交。');
  writer.heading('基本信息', 14);
  writer.paragraph(`姓名：${input.personName?.trim() || '（待填写）'}`);
  writer.paragraph(`联系电话：${input.contactPhone?.trim() || '（待填写）'}`);
  writer.paragraph(`拟联系单位：${input.policeUnit?.trim() || '（待填写）'}`);
  writer.heading('事件说明', 14);
  writer.paragraph(input.incidentSummary?.trim() || '（未填写事件经过；请补充发生时间、经过和已采取措施。）');
  writer.heading('本机转账记录', 14);
  writer.paragraph(`已记录转出合计：${formatYuan(summary.outgoingFen)}`);
  writer.paragraph(`已记录退回合计：${formatYuan(summary.returnedFen)}`);

  if (input.transactions.length === 0) {
    writer.paragraph('暂无本人录入的转账记录。');
  } else {
    for (const transaction of [...input.transactions].sort((a, b) => a.occurredAt.localeCompare(b.occurredAt))) {
      writer.paragraph(
        `${formatDate(transaction.occurredAt)}｜${transaction.direction === 'outgoing' ? '转出' : '退回'}`
        + `｜${formatYuan(transaction.amountFen)}`
        + `｜收款方：${transaction.toName || '未填写'}`
        + `${transaction.toAccount ? `｜账号：${transaction.toAccount}` : ''}`
        + `${transaction.channel ? `｜渠道：${transaction.channel}` : ''}`
        + `${transaction.note ? `｜备注：${transaction.note}` : ''}`,
      );
    }
  }

  writer.heading('本人记录的事件', 14);
  if (input.events.length === 0) {
    writer.paragraph('暂无本人录入的事件。');
  } else {
    for (const event of [...input.events].sort((a, b) => a.occurredAt.localeCompare(b.occurredAt))) {
      writer.paragraph(`${formatDate(event.occurredAt)}｜${event.title}${event.detail ? `｜${event.detail}` : ''}`);
    }
  }

  writer.heading('已勾选的止损步骤', 14);
  const completedLabels = input.completedStopLossSteps
    .map((id) => stopLossLabels[id])
    .filter((label): label is string => !!label);
  writer.paragraph(completedLabels.length ? completedLabels.join('；') : '暂无已勾选步骤。');

  writer.heading('本机证据索引', 14);
  if (input.evidence.length === 0) {
    writer.paragraph('暂无已导入的证据记录。');
  } else {
    for (const record of input.evidence) {
      writer.paragraph(`${record.originalName}｜记录编号：${record.id}｜SHA-256：${record.sha256}`);
    }
  }

  writer.addDisclaimerToPages(
    '仅供本人整理材料使用；是否受理、采取措施或追回资金由有关机构依法依规决定。',
  );
  return document.save({ useObjectStreams: false });
}
