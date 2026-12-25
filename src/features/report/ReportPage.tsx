import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  getCompletedStopLossSteps,
  getEvidenceFile,
  getEvidenceRecords,
  getTimelineEvents,
  getTransactions,
} from '../../db/repositories';
import type { EvidenceRecord, TimelineEventRecord, TransactionRecord } from '../../db/schema';
import { buildEvidencePdf } from '../../lib/export/evidencePdf';
import { loadChinesePdfFont } from '../../lib/export/chineseFont';
import { buildEvidencePackage, type EvidencePackageOutput } from '../../lib/export/packageZip';
import { buildReportPdf, type ReportPdfInput } from '../../lib/export/reportPdf';

type ExportData = {
  events: TimelineEventRecord[];
  transactions: TransactionRecord[];
  evidence: EvidenceRecord[];
  completedStopLossSteps: string[];
};

function readReportInput(form: HTMLFormElement, data: ExportData, generatedAt: string): ReportPdfInput {
  const fields = new FormData(form);
  return {
    generatedAt,
    personName: String(fields.get('personName') ?? ''),
    contactPhone: String(fields.get('contactPhone') ?? ''),
    policeUnit: String(fields.get('policeUnit') ?? ''),
    incidentSummary: String(fields.get('incidentSummary') ?? ''),
    events: data.events,
    transactions: data.transactions,
    evidence: data.evidence,
    completedStopLossSteps: data.completedStopLossSteps,
  };
}

function downloadBytes(bytes: Uint8Array, mimeType: string, fileName: string): void {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  const url = URL.createObjectURL(new Blob([buffer], { type: mimeType }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ReportPage() {
  const formRef = useRef<HTMLFormElement>(null);
  const [data, setData] = useState<ExportData | null>(null);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [reportPdf, setReportPdf] = useState<Uint8Array | null>(null);
  const [packageOutput, setPackageOutput] = useState<EvidencePackageOutput | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    let isMounted = true;
    Promise.all([
      getTimelineEvents(),
      getTransactions(),
      getEvidenceRecords(),
      getCompletedStopLossSteps(),
    ])
      .then(([events, transactions, evidence, completedStopLossSteps]) => {
        if (isMounted) setData({ events, transactions, evidence, completedStopLossSteps });
      })
      .catch(() => {
        if (isMounted) setLoadError('读取本机记录失败。未生成材料；请检查浏览器存储权限后重试。');
      });
    return () => {
      isMounted = false;
    };
  }, []);

  function clearGeneratedFiles() {
    setReportPdf(null);
    setPackageOutput(null);
    setStatus('');
  }

  function readCurrentReport(generatedAt: string): ReportPdfInput {
    if (!formRef.current || !data) throw new Error('本机记录尚未读取完成。');
    return readReportInput(formRef.current, data, generatedAt);
  }

  async function handleGenerateReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data) return;
    setIsBusy(true);
    setError('');
    setStatus('');
    clearGeneratedFiles();
    try {
      const font = await loadChinesePdfFont();
      const output = await buildReportPdf(readCurrentReport(new Date().toISOString()), font);
      setReportPdf(output);
      setStatus('报案陈述 PDF 已在本机生成，未写入数据库。');
    } catch (generationError) {
      setError(generationError instanceof Error ? generationError.message : '生成 PDF 失败。未生成下载文件。');
    } finally {
      setIsBusy(false);
    }
  }

  async function handleGeneratePackage() {
    if (!data) return;
    setIsBusy(true);
    setError('');
    setStatus('');
    clearGeneratedFiles();
    try {
      const generatedAt = new Date().toISOString();
      const report = readCurrentReport(generatedAt);
      const font = await loadChinesePdfFont();
      const [reportBytes, evidencePdf, evidenceByteEntries] = await Promise.all([
        buildReportPdf(report, font),
        buildEvidencePdf(data.evidence, generatedAt, font),
        Promise.all(data.evidence.map(async (record) => {
          const stored = await getEvidenceFile(record.id);
          if (!stored) throw new Error(`本机找不到证据原文件：${record.originalName}。证据包未生成。`);
          return [record.id, new Uint8Array(stored)] as const;
        })),
      ]);
      const output = await buildEvidencePackage({
        evidence: data.evidence,
        evidenceBytesById: new Map(evidenceByteEntries),
        reportPdf: reportBytes,
        evidencePdf,
        createdAt: generatedAt,
      });
      setReportPdf(reportBytes);
      setPackageOutput(output);
      setStatus(`可校验证据包已在本机生成，包含 ${output.fileCount} 个材料文件；未上传。`);
    } catch (generationError) {
      setError(generationError instanceof Error ? generationError.message : '生成证据包失败。未生成下载文件。');
    } finally {
      setIsBusy(false);
    }
  }

  async function copyZipHash() {
    if (!packageOutput) return;
    try {
      await navigator.clipboard.writeText(packageOutput.zipSha256);
      setStatus('ZIP SHA-256 已复制。请单独保存，用于识别整个 ZIP 是否被改写。');
    } catch {
      setStatus('无法自动复制。请手动选择并保存下方 ZIP SHA-256。');
    }
  }

  return (
    <section className="page-card report-page" aria-labelledby="report-title">
      <p className="eyebrow">本机生成，不自动提交</p>
      <h1 id="report-title">报案材料与证据包</h1>
      <p className="muted">
        内容来自你手动填写和本机记录。生成的材料不会上传，也不会自动发送；提交前请逐项核对。
      </p>

      <section className="export-warning" aria-label="材料说明">
        <strong>重要说明</strong>
        <p>本工具不代表公安机关或银行，不证明材料来源真实性，不承诺受理、止付或追回。</p>
        <p>个人信息只用于本次生成，不写入本机数据库。请自行决定是否填写、下载或提交。</p>
      </section>

      {loadError ? (
        <p role="alert" className="form-error">{loadError}</p>
      ) : !data ? (
        <p className="muted" role="status">正在读取本机记录…</p>
      ) : (
        <>
          <section className="export-counts" aria-label="将纳入的本机记录数量">
            <span>转账 {data.transactions.length} 条</span>
            <span>事件 {data.events.length} 条</span>
            <span>证据 {data.evidence.length} 件</span>
          </section>

          <form
            className="timeline-form report-form"
            ref={formRef}
            onSubmit={(event) => void handleGenerateReport(event)}
            onChange={clearGeneratedFiles}
          >
            <h2>可选：填写陈述信息</h2>
            <p className="muted">留空会显示“待填写”。这些字段仅在你点击生成时参与本次 PDF，不会保存。</p>
            <label>
              姓名（可选）
              <input name="personName" maxLength={80} autoComplete="off" />
            </label>
            <label>
              联系电话（可选）
              <input name="contactPhone" type="tel" maxLength={40} autoComplete="off" />
            </label>
            <label>
              拟联系单位（可选）
              <input name="policeUnit" maxLength={120} autoComplete="off" />
            </label>
            <label>
              事件经过（可选）
              <textarea name="incidentSummary" rows={5} maxLength={4000} />
            </label>
            <p className="muted">金额、时间和收款方仅汇总你已录入的记录，不会补算或推断。</p>
            {error && <p className="form-error" role="alert">{error}</p>}
            {status && <p className="save-status" role="status">{status}</p>}
            <button className="button button-secondary" type="submit" disabled={isBusy}>
              {isBusy ? '正在生成…' : '生成报案陈述 PDF'}
            </button>
            {reportPdf && (
              <button
                className="button button-primary"
                type="button"
                onClick={() => downloadBytes(reportPdf, 'application/pdf', '报案陈述.pdf')}
              >
                下载报案陈述 PDF
              </button>
            )}
            <button
              className="button button-primary"
              type="button"
              disabled={isBusy}
              onClick={() => void handleGeneratePackage()}
            >
              {isBusy ? '正在生成…' : '生成可校验证据包 ZIP'}
            </button>
          </form>

          {packageOutput && (
            <section className="package-result" aria-labelledby="package-result-title">
              <h2 id="package-result-title">证据包已生成</h2>
              <p>ZIP 内含报案陈述 PDF、证据清单 PDF、原始证据、manifest、SHA-256 校验值和离线校验页。</p>
              <p>ZIP 使用未压缩存储，便于包内校验页离线读取；文件较大时生成和保存可能需要一些时间。</p>
              <label htmlFor="zip-sha256">请单独保存 ZIP SHA-256</label>
              <textarea id="zip-sha256" readOnly rows={3} value={packageOutput.zipSha256} />
              <div className="button-row">
                <button
                  className="button button-primary"
                  type="button"
                  onClick={() => downloadBytes(packageOutput.zipBytes, 'application/zip', '反诈证据包.zip')}
                >
                  下载证据包 ZIP
                </button>
                <button className="button button-secondary" type="button" onClick={() => void copyZipHash()}>
                  复制 ZIP SHA-256
                </button>
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => downloadBytes(
                    new TextEncoder().encode(`${packageOutput.zipSha256}  反诈证据包.zip\n`),
                    'text/plain;charset=utf-8',
                    '反诈证据包.zip.sha256.txt',
                  )}
                >
                  下载独立校验值
                </button>
              </div>
              <p className="muted">
                manifest 和哈希链可发现文件与清单不一致。若要识别整个 ZIP 被同时重写，请用可信的本地 SHA-256 工具核对单独保存的指纹；ZIP 内的
                <code> verify.html </code>
                可用于离线一致性检查。校验不证明证据来源真实性，也不构成司法鉴定。
              </p>
            </section>
          )}
        </>
      )}
    </section>
  );
}
