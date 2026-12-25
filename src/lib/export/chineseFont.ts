import sourceHanSansUrl from '../../assets/fonts/SourceHanSansCN-Regular.otf?url';

export async function loadChinesePdfFont(): Promise<Uint8Array> {
  const response = await fetch(sourceHanSansUrl);
  if (!response.ok) throw new Error('读取本地中文字体失败，PDF 未生成。');
  return new Uint8Array(await response.arrayBuffer());
}
