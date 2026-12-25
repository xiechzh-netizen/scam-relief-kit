import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { evidenceCategories } from '../../data/evidenceCategories';
import { getEvidenceFile, getEvidenceRecord } from '../../db/repositories';
import type { EvidenceRecord } from '../../db/schema';

export function EvidenceDetailPage() {
  const { id } = useParams();
  const [record, setRecord] = useState<EvidenceRecord | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [error, setError] = useState('');
  const previewUrl = useMemo(
    () => blob && typeof URL.createObjectURL === 'function' ? URL.createObjectURL(blob) : null,
    [blob],
  );

  useEffect(() => {
    let isMounted = true;
    if (!id) {
      setError('证据编号无效。');
      return () => {
        isMounted = false;
      };
    }

    Promise.all([getEvidenceRecord(id), getEvidenceFile(id)])
      .then(([savedRecord, savedBytes]) => {
        if (!isMounted) return;
        if (!savedRecord || !savedBytes) {
          setError('未找到本机证据记录或原始文件。');
          return;
        }
        setRecord(savedRecord);
        setBlob(new Blob([savedBytes], { type: savedRecord.mimeType }));
      })
      .catch(() => {
        if (isMounted) setError('读取本机证据失败。请检查浏览器存储权限。');
      });

    return () => {
      isMounted = false;
    };
  }, [id]);

  useEffect(() => {
    return () => {
      if (previewUrl && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const categoryLabel = evidenceCategories.find(({ id: categoryId }) => categoryId === record?.categoryId)?.label;

  if (error) {
    return (
      <section className="page-card" aria-labelledby="evidence-detail-title">
        <h1 id="evidence-detail-title">证据详情</h1>
        <p role="alert">{error}</p>
        <Link className="back-link" to="/evidence">返回证据中心</Link>
      </section>
    );
  }

  if (!record || !blob) {
    return <section className="page-card" aria-live="polite">正在读取本机证据…</section>;
  }

  return (
    <section className="page-card evidence-detail" aria-labelledby="evidence-detail-title">
      <Link className="back-link" to="/evidence">← 返回证据中心</Link>
      <p className="eyebrow">只读材料</p>
      <h1 id="evidence-detail-title">{record.originalName}</h1>
      {record.mimeType.startsWith('image/') && previewUrl && (
        <img className="evidence-preview" src={previewUrl} alt={`本机证据预览：${record.originalName}`} />
      )}
      {previewUrl ? (
        <a className="button button-secondary" href={previewUrl} download={record.originalName}>
          下载本机原件
        </a>
      ) : (
        <p role="status">当前浏览器不支持本机预览链接；原件仍保存在此浏览器中。</p>
      )}

      <dl className="evidence-metadata">
        <div><dt>类型</dt><dd>{categoryLabel ?? record.categoryId}</dd></div>
        <div><dt>大小</dt><dd>{record.sizeBytes.toLocaleString()} 字节</dd></div>
        <div><dt>MIME</dt><dd>{record.mimeType}</dd></div>
        <div><dt>采集时间</dt><dd>{record.collectedAt}</dd></div>
        <div><dt>采集方式</dt><dd>{record.method === 'camera' ? '相机选择' : '文件 / 相册选择'}</dd></div>
        <div><dt>设备标记</dt><dd>{record.deviceLabel || '未填写'}</dd></div>
        <div><dt>备注</dt><dd>{record.note || '未填写'}</dd></div>
        <div><dt>SHA-256</dt><dd><code>{record.sha256}</code></dd></div>
      </dl>
      <p className="muted">原件只读保存。校验值用于检查文件是否变化，不代表司法鉴定结论。</p>
    </section>
  );
}
