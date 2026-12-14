// Разбор DWG/DXF через LibreDWG (WebAssembly). Используется в фоновом потоке и, при сбое потока, в основном.
import { Dwg_File_Type, LibreDwg } from '../vendor/libredwg/dist/libredwg-web.js';

let lib = null;

function strip(value) {
  // ACIS-данные тел и прочие бинарные массивы не нужны просмотрщику и тяжелы для передачи
  if (value instanceof Uint8Array) return undefined;
  if (typeof value === 'bigint') return Number(value);
  return value;
}

export function looksLikeDxf(buffer) {
  const head = new TextDecoder('latin1').decode(new Uint8Array(buffer, 0, Math.min(64, buffer.byteLength)));
  return /^\s*0\s*[\r\n]+\s*SECTION/.test(head) || head.startsWith('AutoCAD Binary DXF');
}

export async function parseDwgBuffer(buffer, name, progress = () => {}) {
  const t0 = performance.now();
  if (!lib) {
    progress('Загрузка модуля чтения DWG…');
    const dir = new URL('../vendor/libredwg/wasm', import.meta.url).href;
    lib = await LibreDwg.create(dir);
  }
  progress('Разбор файла…');
  const isDxf = /\.dxf$/i.test(name || '') || looksLikeDxf(buffer);
  const dwg = lib.dwg_read_data(buffer, isDxf ? Dwg_File_Type.DXF : Dwg_File_Type.DWG);
  if (!dwg) throw new Error('LibreDWG не смог прочитать файл (повреждён или неподдерживаемая версия)');
  progress('Преобразование объектов…');
  const db = lib.convert(dwg);
  lib.dwg_free(dwg);
  const clean = JSON.parse(JSON.stringify(db, (k, v) => strip(v)));
  return { db: clean, ms: Math.round(performance.now() - t0) };
}
