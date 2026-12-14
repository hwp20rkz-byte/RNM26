// Настройки (localStorage) и недавние файлы (IndexedDB: сами файлы, чтобы открыть без повторного выбора).

const SETTINGS_KEY = 'dwgi.settings.v1';
const DB_NAME = 'dwgi';
const MAX_RECENT = 6;
const MAX_RECENT_BYTES = 40 * 1024 * 1024;

export function loadSettings(defaults) {
  try { return { ...defaults, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') }; } catch { return { ...defaults }; }
}

export function saveSettings(s) {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch { /* квота */ }
}

function db() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in globalThis)) { reject(new Error('IndexedDB недоступна')); return; }
    const rq = indexedDB.open(DB_NAME, 1);
    rq.onupgradeneeded = () => {
      const d = rq.result;
      if (!d.objectStoreNames.contains('recent')) d.createObjectStore('recent', { keyPath: 'key' });
      if (!d.objectStoreNames.contains('markup')) d.createObjectStore('markup', { keyPath: 'key' });
    };
    rq.onsuccess = () => resolve(rq.result);
    rq.onerror = () => reject(rq.error);
  });
}

function tx(store, mode, fn) {
  return db().then((d) => new Promise((resolve, reject) => {
    const t = d.transaction(store, mode);
    const st = t.objectStore(store);
    const out = fn(st);
    t.oncomplete = () => resolve(out && 'result' in out ? out.result : out);
    t.onerror = () => reject(t.error);
  }));
}

export const fileKey = (name, size) => `${name}|${size}`;

export async function addRecent(name, buffer) {
  if (buffer.byteLength > MAX_RECENT_BYTES) return;
  const key = fileKey(name, buffer.byteLength);
  try {
    const list = await listRecent();
    await tx('recent', 'readwrite', (st) => {
      st.put({ key, name, size: buffer.byteLength, time: Date.now(), data: buffer });
      list.filter((r) => r.key !== key).slice(MAX_RECENT - 1).forEach((r) => st.delete(r.key));
    });
  } catch { /* не критично */ }
}

export async function listRecent() {
  try {
    const all = await tx('recent', 'readonly', (st) => st.getAll());
    return (all || []).map(({ data, ...meta }) => meta).sort((a, b) => b.time - a.time);
  } catch { return []; }
}

export async function getRecent(key) {
  try { return await tx('recent', 'readonly', (st) => st.get(key)); } catch { return null; }
}

export async function removeRecent(key) {
  try { await tx('recent', 'readwrite', (st) => st.delete(key)); } catch { /* */ }
}

export async function loadMarkup(key) {
  try { return (await tx('markup', 'readonly', (st) => st.get(key)))?.strokes || []; } catch { return []; }
}

export async function saveMarkup(key, strokes) {
  try { await tx('markup', 'readwrite', (st) => st.put({ key, strokes })); } catch { /* */ }
}
