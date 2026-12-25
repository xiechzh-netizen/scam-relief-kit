export function createStandaloneVerifierHtml(): string {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>反诈紧急包 · 证据包校验</title>
  <style>
    :root{font-family:system-ui,"Microsoft YaHei",sans-serif;color:#18372b;background:#f5f6f2}
    body{max-width:760px;margin:0 auto;padding:24px 18px;line-height:1.6}
    main{background:#fff;border:1px solid #dce4dd;border-radius:16px;padding:20px}
    h1{font-size:26px;line-height:1.3}
    label{display:grid;gap:6px;margin:16px 0;font-weight:700}
    input{font:inherit;max-width:100%;padding:10px;border:1px solid #b9c9be;border-radius:8px}
    button{min-height:44px;padding:0 16px;border:0;border-radius:10px;color:#fff;background:#176044;font:inherit;font-weight:700}
    .notice{padding:12px;border-radius:10px;background:#fff8e8;color:#674618}
    #result{padding:12px;border-radius:10px;background:#edf5ef;font-weight:700}
    #result.error{background:#fff0e7;color:#812d1c}
    li{margin:8px 0;overflow-wrap:anywhere}
    code{font-size:12px}
  </style>
</head>
<body>
  <main>
    <p>本页面离线运行，不上传文件，不访问网络。</p>
    <h1>证据包校验</h1>
    <p>Decompression is not needed for this stored ZIP. 请使用原始导出的 ZIP 文件。</p>
    <label>选择证据包 ZIP<input id="zip" type="file" accept=".zip,application/zip"></label>
    <label>独立保存的 ZIP SHA-256（完整校验必需）<input id="expected" type="text" spellcheck="false" autocomplete="off" placeholder="64 位十六进制摘要"></label>
    <p class="notice">manifest 与文件摘要可检查包内一致性。完整比对需要填写单独保存的 ZIP SHA-256；由于本校验页也在 ZIP 内，若要对抗有意篡改，请使用可信的本地 SHA-256 工具核对该指纹。本校验不证明材料来源真实性，也不构成司法鉴定。</p>
    <button id="verify" type="button">开始校验</button>
    <p id="result" role="status">请选择 ZIP 文件。</p>
    <ul id="details"></ul>
  </main>
<script>
(() => {
  const zipInput = document.getElementById('zip');
  const expectedInput = document.getElementById('expected');
  const resultNode = document.getElementById('result');
  const detailsNode = document.getElementById('details');
  const encoder = new TextEncoder();
  const decoder = new TextDecoder('utf-8', {fatal:true});
  const zeroHash = '0'.repeat(64);
  const chainFormula = 'SHA-256(UTF-8(previousHash + LF + canonical({path,sizeBytes,sha256})))';

  function canonical(value) {
    if (value === null || typeof value === 'string' || typeof value === 'boolean') return JSON.stringify(value);
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) throw new Error('清单中有无效数字。');
      return JSON.stringify(value);
    }
    if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
    if (value && typeof value === 'object') {
      return '{' + Object.keys(value).filter(key => value[key] !== undefined).sort()
        .map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
    }
    throw new Error('清单包含无法读取的数据。');
  }

  function hex(bytes) {
    return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
  }

  async function sha256(bytes) {
    return hex(await crypto.subtle.digest('SHA-256', bytes));
  }

  function safePath(path) {
    return typeof path === 'string' && path.length > 0 && !path.startsWith('/')
      && !path.includes('\\\\') && !/[\\u0000-\\u001f]/.test(path)
      && path.split('/').every(part => part && part !== '.' && part !== '..');
  }

  function readStoredZip(buffer) {
    const view = new DataView(buffer);
    const bytes = new Uint8Array(buffer);
    const minimum = Math.max(0, buffer.byteLength - 22 - 65535);
    let endOffset = -1;
    for (let offset = buffer.byteLength - 22; offset >= minimum; offset -= 1) {
      if (view.getUint32(offset, true) === 0x06054b50) { endOffset = offset; break; }
    }
    if (endOffset < 0) throw new Error('找不到 ZIP 目录。');
    const count = view.getUint16(endOffset + 10, true);
    const directoryOffset = view.getUint32(endOffset + 16, true);
    const entries = Object.create(null);
    let offset = directoryOffset;
    for (let index = 0; index < count; index += 1) {
      if (view.getUint32(offset, true) !== 0x02014b50) throw new Error('ZIP 目录结构无效。');
      const method = view.getUint16(offset + 10, true);
      const compressedSize = view.getUint32(offset + 20, true);
      const size = view.getUint32(offset + 24, true);
      const nameLength = view.getUint16(offset + 28, true);
      const extraLength = view.getUint16(offset + 30, true);
      const commentLength = view.getUint16(offset + 32, true);
      const localOffset = view.getUint32(offset + 42, true);
      const nameStart = offset + 46;
      const name = decoder.decode(bytes.subarray(nameStart, nameStart + nameLength));
      if (method !== 0 || compressedSize !== size) throw new Error('该页面只支持本工具生成的未压缩 ZIP。');
      if (view.getUint32(localOffset, true) !== 0x04034b50) throw new Error('ZIP 文件头无效。');
      const dataStart = localOffset + 30 + view.getUint16(localOffset + 26, true) + view.getUint16(localOffset + 28, true);
      const dataEnd = dataStart + size;
      if (dataEnd > buffer.byteLength) throw new Error('ZIP 文件内容不完整。');
      if (Object.prototype.hasOwnProperty.call(entries, name)) throw new Error('ZIP 中存在重复路径。');
      entries[name] = bytes.slice(dataStart, dataEnd);
      offset = nameStart + nameLength + extraLength + commentLength;
    }
    return entries;
  }

  function addCheck(label, valid, detail) {
    const item = document.createElement('li');
    item.textContent = (valid ? '✓ ' : '✗ ') + label + (detail ? '：' + detail : '');
    detailsNode.appendChild(item);
  }

  async function run() {
    detailsNode.replaceChildren();
    resultNode.classList.remove('error');
    const file = zipInput.files && zipInput.files[0];
    if (!file) throw new Error('请选择 ZIP 文件。');
    const buffer = await file.arrayBuffer();
    const entries = readStoredZip(buffer);
    const manifestBytes = entries['manifest.json'];
    const checksumBytes = entries['manifest.sha256'];
    if (!manifestBytes || !checksumBytes) throw new Error('缺少 manifest.json 或 manifest.sha256。');
    const manifestText = decoder.decode(manifestBytes);
    const manifest = JSON.parse(manifestText);
    const expectedManifest = decoder.decode(checksumBytes).trim().toLowerCase();
    const actualManifest = await sha256(manifestBytes);
    const canonicalText = canonical(manifest) + '\\n';
    const manifestValid = manifestText === canonicalText && expectedManifest === actualManifest;
    addCheck('manifest.sha256', manifestValid, manifestValid ? actualManifest : '清单或摘要不一致');

    let chainValid = manifest.schemaVersion === 1 && manifest.algorithm === 'SHA-256'
      && manifest.chain && manifest.chain.algorithm === 'SHA-256'
      && manifest.chain.formula === chainFormula && Array.isArray(manifest.files);
    let previousHash = zeroHash;
    const listed = new Set();
    for (const entry of (Array.isArray(manifest.files) ? manifest.files : [])) {
      if (!safePath(entry.path) || listed.has(entry.path.toLowerCase())) {
        chainValid = false;
        addCheck(String(entry.path || '无效路径'), false, '路径无效或重复');
        continue;
      }
      listed.add(entry.path.toLowerCase());
      const data = entries[entry.path];
      const actual = data ? await sha256(data) : '';
      const contentValid = !!data && data.byteLength === entry.sizeBytes && actual === entry.sha256;
      const chainHash = await sha256(encoder.encode(previousHash + '\\n' + canonical({
        path: entry.path, sizeBytes: entry.sizeBytes, sha256: entry.sha256,
      })));
      const entryValid = entry.previousHash === previousHash && entry.chainHash === chainHash;
      addCheck(entry.path, contentValid && entryValid, contentValid ? (entryValid ? actual : '哈希链不一致') : '文件摘要或大小不一致');
      if (!contentValid || !entryValid) chainValid = false;
      previousHash = entry.chainHash;
    }
    const actualPaths = Object.keys(entries).filter(path =>
      !['manifest.json', 'manifest.sha256', 'verify.html'].includes(path)
    ).map(path => path.toLowerCase()).sort();
    const expectedPaths = Array.from(listed).sort();
    const pathsValid = actualPaths.length === expectedPaths.length
      && actualPaths.every((path, index) => path === expectedPaths[index]);
    chainValid = chainValid && pathsValid && manifest.chain.head === previousHash
      && Array.isArray(manifest.evidence)
      && manifest.evidence.every(item => manifest.files.some(entry =>
        entry.path === item.path && entry.sha256 === item.sha256
      ));
    addCheck('顺序哈希链与文件集合', chainValid, chainValid ? manifest.chain.head : '链条或文件集合不一致');

    const expectedZip = expectedInput.value.trim().toLowerCase();
    let zipHashValid = null;
    if (expectedZip) {
      const actualZip = await sha256(buffer);
      zipHashValid = /^[a-f0-9]{64}$/.test(expectedZip) && expectedZip === actualZip;
      addCheck('独立 ZIP SHA-256', zipHashValid, zipHashValid ? actualZip : '与输入指纹不一致');
    }
    const valid = manifestValid && chainValid && zipHashValid === true;
    resultNode.classList.toggle('error', !valid);
    resultNode.textContent = valid
      ? (zipHashValid === true
        ? '校验通过：清单、文件、哈希链和独立 ZIP 指纹一致。此结果不证明材料来源真实性。'
        : '未完成完整校验：请填写导出时单独保存的 ZIP SHA-256，以确认整个压缩包未被整体改写。')
      : '校验失败：请查看下方失败项。不要把失败包视为未修改。';
  }

  document.getElementById('verify').addEventListener('click', () => {
    run().catch(error => {
      detailsNode.replaceChildren();
      resultNode.classList.add('error');
      resultNode.textContent = error instanceof Error ? error.message : '校验失败。';
    });
  });
})();
</script>
</body>
</html>`;
}
