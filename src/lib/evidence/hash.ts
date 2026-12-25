export async function computeSha256(data: ArrayBuffer | Uint8Array): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('当前浏览器不支持安全的 SHA-256 计算；文件未保存。');
  }

  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  const exactBuffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(exactBuffer).set(bytes);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', exactBuffer);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
