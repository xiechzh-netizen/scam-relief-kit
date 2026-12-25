import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { evidenceCategories, type EvidenceCategoryId } from '../../data/evidenceCategories';
import { getEvidenceConsents, getEvidenceRecords, setEvidenceConsent } from '../../db/repositories';
import type { EvidenceConsentRecord, EvidenceRecord } from '../../db/schema';
import { importEvidence } from '../../lib/evidence/importEvidence';

type DuplicateNotice = {
  fileName: string;
  evidenceId: string;
};

const collectionRules = [
  '先固定，再操作：不要恢复出厂、删除聊天或短信；能导出原件就不要只留截图。',
  '只采与本案有关的材料，例如聊天、转账、对方发来的链接或收款账号。',
  '每类材料单独授权；可随时撤回。拒绝授权不会影响使用其他功能。',
];

export function EvidencePage() {
  const [records, setRecords] = useState<EvidenceRecord[]>([]);
  const [consents, setConsents] = useState<EvidenceConsentRecord[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<EvidenceCategoryId | null>(null);
  const [deviceLabel, setDeviceLabel] = useState('');
  const [note, setNote] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingConsent, setIsSavingConsent] = useState(false);
  const [status, setStatus] = useState('');
  const [duplicateNotices, setDuplicateNotices] = useState<DuplicateNotice[]>([]);

  async function refreshLocalData() {
    const [savedRecords, savedConsents] = await Promise.all([
      getEvidenceRecords(),
      getEvidenceConsents(),
    ]);
    setRecords(savedRecords);
    setConsents(savedConsents);
  }

  useEffect(() => {
    let isMounted = true;
    refreshLocalData()
      .catch(() => {
        if (isMounted) setStatus('读取本机证据库失败。请检查浏览器存储权限；文件不会上传。');
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const selectedCategory = evidenceCategories.find(({ id }) => id === selectedCategoryId);
  const selectedConsent = consents.find(({ categoryId }) => categoryId === selectedCategoryId)?.granted ?? false;

  async function changeConsent(categoryId: EvidenceCategoryId, granted: boolean) {
    setIsSavingConsent(true);
    setStatus('');
    try {
      await setEvidenceConsent(categoryId, granted);
      setConsents(await getEvidenceConsents());
      setStatus(granted
        ? '本机已记录此类材料的授权。'
        : '授权已撤回；已有材料仍保留在本机，可在隐私页删除。');
    } catch {
      setStatus('授权状态保存失败；未能继续操作。请检查浏览器存储权限。');
    } finally {
      setIsSavingConsent(false);
    }
  }

  async function handleFilesSelected(
    fileList: FileList | null,
    method: 'file-picker' | 'camera',
    input: HTMLInputElement,
  ) {
    const files = Array.from(fileList ?? []);
    input.value = '';
    if (!selectedCategoryId || files.length === 0) return;

    const stored: string[] = [];
    const duplicates: DuplicateNotice[] = [];
    const failures: string[] = [];
    setDuplicateNotices([]);

    for (const file of files) {
      try {
        const result = await importEvidence(file, {
          categoryId: selectedCategoryId,
          deviceLabel,
          method,
          note,
        });
        if (result.kind === 'stored') stored.push(file.name);
        else duplicates.push({ fileName: file.name, evidenceId: result.id });
      } catch (error) {
        const message = error instanceof Error ? error.message : '未知错误';
        failures.push(`${file.name}：${message}`);
      }
    }

    try {
      await refreshLocalData();
    } catch {
      failures.push('文件已处理，但刷新本机证据列表失败。请重新打开本页检查。');
    }

    const messages = [
      stored.length ? `已在本机保存 ${stored.length} 份材料，并计算 SHA-256。` : '',
      duplicates.length ? `同哈希材料已存在，未重复保存 ${duplicates.length} 份。` : '',
      failures.length ? `未完成：${failures.join('；')}` : '',
    ].filter(Boolean);
    setDuplicateNotices(duplicates);
    setStatus(messages.join(' '));
  }

  return (
    <section className="page-card evidence-page" aria-labelledby="evidence-title">
      <p className="eyebrow">只采与本案相关的材料</p>
      <h1 id="evidence-title">证据中心</h1>
      <p className="muted">
        文件只在本机计算 SHA-256 并保存在此浏览器，不会上传。保留手机和原始记录；本工具不构成司法鉴定。
      </p>

      <section className="collection-rules" aria-labelledby="collection-rules-title">
        <h2 id="collection-rules-title">采集前先看</h2>
        <ol>
          {collectionRules.map((rule) => <li key={rule}>{rule}</li>)}
        </ol>
      </section>

      <section aria-labelledby="category-title">
        <h2 id="category-title" className="section-title">选择材料类型</h2>
        <div className="evidence-categories">
          {evidenceCategories.map((category) => (
            <button
              className={`category-card${selectedCategoryId === category.id ? ' is-selected' : ''}`}
              type="button"
              key={category.id}
              aria-pressed={selectedCategoryId === category.id}
              onClick={() => {
                setSelectedCategoryId(category.id);
                setStatus('');
              }}
            >
              <strong>{category.label}</strong>
              <small>{category.source}</small>
            </button>
          ))}
        </div>
      </section>

      {selectedCategory && (
        <section className="evidence-import" aria-labelledby="import-title">
          <h2 id="import-title">采集：{selectedCategory.label}</h2>
          <p className="muted">
            请选择本人设备中与本案相关的文件。计算哈希失败时不会保存材料。
          </p>
          <label className="consent-label">
            <input
              type="checkbox"
              checked={selectedConsent}
              disabled={isSavingConsent}
              onChange={(event) => void changeConsent(selectedCategory.id, event.target.checked)}
            />
            <span>
              我同意本工具仅在本机保存我主动选择的「{selectedCategory.label}」材料，并计算校验值。
              这不是司法鉴定或警方受理。
            </span>
          </label>
          {selectedConsent && (
            <>
              <div className="evidence-fields">
                <label>
                  设备标记（可选）
                  <input value={deviceLabel} onChange={(event) => setDeviceLabel(event.target.value)} />
                </label>
                <label>
                  备注（可选）
                  <textarea rows={2} value={note} onChange={(event) => setNote(event.target.value)} />
                </label>
              </div>
              <div className="evidence-file-inputs">
                <label>
                  选择文件 / 相册（可多选）
                  <input
                    type="file"
                    multiple
                    aria-label="从文件或相册选择"
                    onChange={(event) => void handleFilesSelected(event.currentTarget.files, 'file-picker', event.currentTarget)}
                  />
                </label>
                <label>
                  使用相机拍摄（支持的设备）
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    aria-label="使用相机拍摄"
                    onChange={(event) => void handleFilesSelected(event.currentTarget.files, 'camera', event.currentTarget)}
                  />
                </label>
              </div>
              <button
                className="button button-secondary"
                type="button"
                disabled={isSavingConsent}
                onClick={() => void changeConsent(selectedCategory.id, false)}
              >
                撤回此类授权
              </button>
            </>
          )}
        </section>
      )}

      <p className="save-status" role="status" aria-live="polite">
        {isLoading ? '正在读取本机证据库…' : status}
      </p>
      {duplicateNotices.length > 0 && (
        <ul className="duplicate-notices" aria-label="已存在的同哈希材料">
          {duplicateNotices.map(({ fileName, evidenceId }) => (
            <li key={`${fileName}-${evidenceId}`}>
              {fileName}：<Link to={`/evidence/${evidenceId}`}>查看已有材料</Link>
            </li>
          ))}
        </ul>
      )}

      <section aria-labelledby="evidence-list-title">
        <h2 id="evidence-list-title" className="section-title">已保存的材料</h2>
        {isLoading ? null : records.length === 0 ? (
          <p className="empty-state">还没有材料。你可以先选择类型和授权，再手动导入。</p>
        ) : (
          <ul className="evidence-list">
            {records.map((record) => (
              <li key={record.id}>
                <Link to={`/evidence/${record.id}`}>
                  <strong>{record.originalName}</strong>
                  <span>
                    {evidenceCategories.find(({ id }) => id === record.categoryId)?.label ?? record.categoryId}
                    {' · '}{record.collectedAt}
                  </span>
                  <code>SHA-256 {record.sha256.slice(0, 12)}…</code>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
