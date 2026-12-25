import { useEffect, useState } from 'react';
import { evidenceCategories } from '../../data/evidenceCategories';
import {
  deleteAllLocalData,
  getEvidenceConsents,
  getEvidenceFile,
  getLocalDataSnapshot,
  setEvidenceConsent,
  type LocalDataSnapshot,
} from '../../db/repositories';
import type { EvidenceConsentRecord } from '../../db/schema';
import { buildEvidencePdf } from '../../lib/export/evidencePdf';
import { loadChinesePdfFont } from '../../lib/export/chineseFont';
import { buildLocalDataArchive } from '../../lib/export/localDataArchive';
import { buildReportPdf } from '../../lib/export/reportPdf';
import type { EvidencePackageOutput } from '../../lib/export/packageZip';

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

function describeError(action: string, cause: unknown): string {
  const detail = cause instanceof Error ? ` ${cause.message}` : '';
  return `${action}${detail}`;
}

export function PrivacyPage() {
  const [snapshot, setSnapshot] = useState<LocalDataSnapshot | null>(null);
  const [consents, setConsents] = useState<EvidenceConsentRecord[]>([]);
  const [archive, setArchive] = useState<EvidencePackageOutput | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [busyConsent, setBusyConsent] = useState('');
  const [deleteConfirmation, setDeleteConfirmation] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    let isMounted = true;
    Promise.all([getLocalDataSnapshot(), getEvidenceConsents()])
      .then(([localSnapshot, savedConsents]) => {
        if (!isMounted) return;
        setSnapshot(localSnapshot);
        setConsents(savedConsents);
      })
      .catch((cause: unknown) => {
        if (isMounted) setLoadError(describeError('读取本机数据失败。', cause));
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  async function revokeConsent(categoryId: EvidenceConsentRecord['categoryId']) {
    setBusyConsent(categoryId);
    setError('');
    setStatus('');
    try {
      await setEvidenceConsent(categoryId, false);
      const updatedAt = new Date().toISOString();
      const savedConsents = consents.map((consent) => (
        consent.categoryId === categoryId
          ? { ...consent, granted: false, updatedAt }
          : consent
      ));
      setConsents(savedConsents);
      setSnapshot((current) => current ? { ...current, evidenceConsents: savedConsents } : current);
      setArchive(null);
      setStatus('授权已撤销，数据只更新在本机。');
    } catch (cause) {
      setError(describeError('撤销授权失败；原授权状态可能未改变。', cause));
    } finally {
      setBusyConsent('');
    }
  }

  async function exportAllLocalData() {
    if (!snapshot) return;
    setIsExporting(true);
    setError('');
    setStatus('');
    setArchive(null);
    try {
      const createdAt = new Date().toISOString();
      const font = await loadChinesePdfFont();
      const [reportPdf, evidencePdf, evidenceEntries] = await Promise.all([
        buildReportPdf({
          generatedAt: createdAt,
          events: snapshot.timelineEvents,
          transactions: snapshot.transactions,
          evidence: snapshot.evidenceRecords,
          completedStopLossSteps: snapshot.stopLossRecords.flatMap(({ completedStepIds }) => completedStepIds),
        }, font),
        buildEvidencePdf(snapshot.evidenceRecords, createdAt, font),
        Promise.all(snapshot.evidenceRecords.map(async (record) => {
          const data = await getEvidenceFile(record.id);
          if (!data) throw new Error(`找不到原始证据文件：${record.originalName}。未生成导出包。`);
          return [record.id, new Uint8Array(data)] as const;
        })),
      ]);
      const output = await buildLocalDataArchive({
        snapshot,
        evidenceBytesById: new Map(evidenceEntries),
        reportPdf,
        evidencePdf,
        createdAt,
      });
      setArchive(output);
      setStatus(`完整本机数据包已生成，包含 ${output.fileCount} 个带校验条目的文件；尚未下载或上传。`);
    } catch (cause) {
      setError(describeError('导出失败；未生成可下载的数据包。', cause));
    } finally {
      setIsExporting(false);
    }
  }

  async function confirmDeleteAll() {
    setError('');
    setStatus('');
    try {
      await deleteAllLocalData();
      setSnapshot({
        stopLossRecords: [],
        evidenceRecords: [],
        evidenceConsents: [],
        timelineEvents: [],
        transactions: [],
        nextStepRecords: [],
        progressRecords: [],
        auditLog: [],
      });
      setConsents([]);
      setArchive(null);
      setDeleteConfirmation(false);
      setStatus('本机数据已删除。');
    } catch (cause) {
      setError(describeError('删除失败；部分本机数据可能仍保留。', cause));
    }
  }

  const consentByCategory = new Map(consents.map((consent) => [consent.categoryId, consent]));

  return (
    <section className="page-card privacy-page" aria-labelledby="privacy-title">
      <p className="eyebrow">数据只在当前浏览器</p>
      <h1 id="privacy-title">隐私与数据</h1>
      <p className="muted">
        本工具无后端、无登录、不会上传数据。IndexedDB 内容属于当前浏览器配置文件；本 MVP 不提供静态数据加密。
        家人卡回拨号码只在页面内存中，不纳入本机数据包。
      </p>

      {loadError ? (
        <p className="form-error" role="alert">{loadError}</p>
      ) : isLoading ? (
        <p className="muted" role="status">正在读取本机数据…</p>
      ) : snapshot && (
        <>
          <section className="privacy-section" aria-labelledby="local-storage-title">
            <h2 id="local-storage-title">本机存储范围</h2>
            <ul>
              <li>止损步骤、证据元数据与原始文件、采集授权、时间线和转账记录。</li>
              <li>行动清单、本人填写的进度和操作审计记录。</li>
              <li>生成的 PDF 和 ZIP 只在你主动下载后保存到所选位置；不会留存在应用数据库。</li>
            </ul>
            <p className="muted">
              离线缓存仅包含应用页面、脚本、样式、图标和内嵌字体，不包含任何 IndexedDB 数据或导入的证据文件。
            </p>
          </section>

          <section className="privacy-section" aria-labelledby="consent-title">
            <h2 id="consent-title">证据采集授权</h2>
            <p className="muted">撤销授权会阻止该类别未来导入；不会自动删除已保存的证据。</p>
            <ul className="consent-list">
              {evidenceCategories.map((category) => {
                const consent = consentByCategory.get(category.id);
                return (
                  <li key={category.id}>
                    <span>
                      <strong>{category.label}</strong>
                      <small>{consent?.granted ? '当前已授权' : '未授权或已撤销'}</small>
                    </span>
                    {consent?.granted && (
                      <button
                        className="text-button"
                        type="button"
                        disabled={!!busyConsent || isExporting}
                        onClick={() => void revokeConsent(category.id)}
                      >
                        撤销{category.label}采集授权
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="privacy-section" aria-labelledby="export-all-title">
            <h2 id="export-all-title">导出全部本机数据</h2>
            <p className="muted">
              生成含记录 JSON、原始证据、两份 PDF、manifest、SHA-256 哈希链和离线校验页的 ZIP。
              导出在本机完成，不会自动下载或发送。
            </p>
            <p className="muted">
              当前记录：证据 {snapshot.evidenceRecords.length} 件、事件 {snapshot.timelineEvents.length} 条、
              转账 {snapshot.transactions.length} 条、后续行动 {snapshot.nextStepRecords.length} 条。
            </p>
            <button
              className="button button-primary"
              type="button"
              disabled={isExporting || !!busyConsent}
              onClick={() => void exportAllLocalData()}
            >
              {isExporting ? '正在本机生成…' : '生成完整数据 ZIP'}
            </button>
            {archive && (
              <div className="package-result">
                <h3>数据包已生成，尚未下载</h3>
                <label htmlFor="local-export-sha256">请单独保存 ZIP SHA-256</label>
                <textarea id="local-export-sha256" readOnly rows={3} value={archive.zipSha256} />
                <button
                  className="button button-primary"
                  type="button"
                  onClick={() => downloadBytes(archive.zipBytes, 'application/zip', '反诈全部本机数据.zip')}
                >
                  下载完整数据 ZIP
                </button>
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => downloadBytes(
                    new TextEncoder().encode(`${archive.zipSha256}  反诈全部本机数据.zip\n`),
                    'text/plain;charset=utf-8',
                    '反诈全部本机数据.zip.sha256.txt',
                  )}
                >
                  下载独立校验值
                </button>
              </div>
            )}
          </section>

          <section className="privacy-section privacy-delete" aria-labelledby="delete-all-title">
            <h2 id="delete-all-title">删除全部本机数据</h2>
            <p>此操作不可撤回，会删除 IndexedDB 中的所有止损、证据、授权、时间线、转账、行动、进度和审计记录。</p>
            {!deleteConfirmation ? (
              <button
                className="button button-secondary"
                type="button"
                disabled={isExporting || !!busyConsent}
                onClick={() => {
                  setError('');
                  setStatus('');
                  setDeleteConfirmation(true);
                }}
              >
                删除全部本机数据
              </button>
            ) : (
              <div className="button-row">
                <button className="button button-primary" type="button" onClick={() => void confirmDeleteAll()}>
                  确认永久删除全部本机数据
                </button>
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => setDeleteConfirmation(false)}
                >
                  取消删除
                </button>
              </div>
            )}
          </section>
        </>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      {status && <p className="save-status" role="status">{status}</p>}
    </section>
  );
}
