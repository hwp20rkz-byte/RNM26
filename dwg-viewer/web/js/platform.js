// Платформенный слой: браузер или Android WebView (мост window.AndroidHost).
// В браузере файлы открываются через <input type=file>/перетаскивание, сохраняются через <a download>.

const host = typeof window !== 'undefined' ? window.AndroidHost : undefined;
export const isAndroid = !!host;

/** Сохранить/поделиться файлом. action: 'save' | 'share'. */
export async function saveBlob(blob, name, mime, action = 'save') {
  if (host) {
    const id = host.beginFile(name, mime || blob.type || 'application/octet-stream');
    const buf = new Uint8Array(await blob.arrayBuffer());
    const CH = 512 * 1024; // кусками: строка через мост ограничена
    for (let i = 0; i < buf.length; i += CH) host.appendFile(id, bytesToBase64(buf.subarray(i, i + CH)));
    host.finishFile(id, action);
    return;
  }
  if (action === 'share' && navigator.canShare) {
    const file = new File([blob], name, { type: mime || blob.type });
    if (navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export function bytesToBase64(bytes) {
  let s = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) s += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
  return btoa(s);
}

/** Запрос открытия файла: на Android — системный выбор документов (SAF). */
export function requestOpen(fallbackInput) {
  if (host && host.openDocument) { host.openDocument(); return; }
  fallbackInput.click();
}

/**
 * Android передаёт открытый файл так: window.onHostFile(name, url) — url на внутреннем
 * сервере ассетов (https://appassets.androidplatform.net/incoming/...), откуда его читает fetch.
 */
export function onHostFile(cb) {
  window.onHostFile = async (name, url) => {
    try {
      const buf = await (await fetch(url)).arrayBuffer();
      cb(buf, name);
    } catch (e) { cb(null, name, e); }
  };
  if (host && host.ready) host.ready();
}

export function hostToast(msg) { if (host && host.toast) host.toast(msg); }
