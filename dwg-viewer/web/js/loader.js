// Загрузка документа: разбор в Worker, построение сцены.
import { SceneBuilder, sceneExtents } from './scene.js';

let worker = null;
let seq = 0;
const pending = new Map();

function getWorker() {
  if (worker) return worker;
  worker = new Worker(new URL('./dwg-worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = (ev) => {
    const p = pending.get(ev.data.id);
    if (!p) return;
    if (ev.data.progress) { p.onProgress?.(ev.data.progress); return; }
    pending.delete(ev.data.id);
    if (ev.data.error) p.reject(new Error(ev.data.error));
    else p.resolve(ev.data);
  };
  worker.onerror = (e) => {
    for (const p of pending.values()) p.reject(new Error(e.message || 'Ошибка фонового потока'));
    pending.clear();
    worker = null;
  };
  return worker;
}

function parseInWorker(buffer, name, onProgress) {
  return new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject, onProgress });
    try { getWorker().postMessage({ id, buffer, name }, [buffer]); } catch (e) { pending.delete(id); reject(e); }
  });
}

let workerBroken = false;

/**
 * Разбор в Worker; если поток не запускается (часть WebView не пропускает запросы модуля из потока),
 * повторяем в основном потоке. Ошибку самого файла не повторяем.
 */
export async function parseDwg(buffer, name, onProgress) {
  if (!workerBroken && typeof Worker !== 'undefined') {
    try {
      return await parseInWorker(buffer.slice(0), name, onProgress);
    } catch (e) {
      if (/LibreDWG не смог/.test(e.message)) throw e;
      console.warn('Worker недоступен, разбор в основном потоке:', e.message);
      workerBroken = true;
      worker?.terminate?.(); worker = null;
    }
  }
  const { parseDwgBuffer } = await import('./dwg-parse.js');
  return parseDwgBuffer(buffer, name, onProgress);
}

/** Открывает документ: возвращает базу, построитель сцены, примитивы модели и листы. */
export async function openDocument(buffer, name, onProgress) {
  const size = buffer.byteLength;
  const head = new TextDecoder('latin1').decode(new Uint8Array(buffer, 0, Math.min(6, size)));
  const res = await parseDwg(buffer, name, onProgress);
  onProgress?.('Построение геометрии…');
  const builder = new SceneBuilder(res.db);
  const model = builder.buildModel();
  return {
    name,
    size,
    acadVersion: head,
    parseMs: res.ms,
    db: res.db,
    builder,
    model,
    extents: sceneExtents(model),
    layouts: builder.layouts(),
  };
}

export const ACAD_VERSIONS = {
  AC1009: 'R11/R12', AC1012: 'R13', AC1014: 'R14', AC1015: 'AutoCAD 2000',
  AC1018: 'AutoCAD 2004', AC1021: 'AutoCAD 2007', AC1024: 'AutoCAD 2010',
  AC1027: 'AutoCAD 2013', AC1032: 'AutoCAD 2018',
};
