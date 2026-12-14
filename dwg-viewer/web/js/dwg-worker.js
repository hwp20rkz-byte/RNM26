// Фоновый поток: разбор DWG/DXF, чтобы интерфейс не замирал.
import { parseDwgBuffer } from './dwg-parse.js';

self.onmessage = async (ev) => {
  const { id, buffer, name } = ev.data;
  try {
    const res = await parseDwgBuffer(buffer, name, (m) => self.postMessage({ id, progress: m }));
    self.postMessage({ id, ...res });
  } catch (err) {
    self.postMessage({ id, error: String(err?.message || err) });
  }
};
