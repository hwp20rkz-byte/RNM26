// Копирует сторонние библиотеки из node_modules в web/vendor (для WebView и браузера).
import { cpSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const nm = join(root, 'node_modules');
const out = join(root, 'web', 'vendor');
if (existsSync(out)) rmSync(out, { recursive: true });
const files = [
  ['@mlightcad/libredwg-web/dist/libredwg-web.js', 'libredwg/dist/libredwg-web.js'],
  ['@mlightcad/libredwg-web/wasm/libredwg-web.js', 'libredwg/wasm/libredwg-web.js'],
  ['@mlightcad/libredwg-web/wasm/libredwg-web.wasm', 'libredwg/wasm/libredwg-web.wasm'],
  ['jspdf/dist/jspdf.umd.min.js', 'jspdf.umd.min.js'],
  ['dejavu-fonts-ttf/ttf/DejaVuSansCondensed.ttf', 'fonts/DejaVuSansCondensed.ttf'],
  ['dejavu-fonts-ttf/ttf/DejaVuSansCondensed-Bold.ttf', 'fonts/DejaVuSansCondensed-Bold.ttf'],
  ['@fontsource-variable/inter/files/inter-latin-wght-normal.woff2', 'fonts/inter-latin-wght-normal.woff2'],
  ['@fontsource-variable/inter/files/inter-cyrillic-wght-normal.woff2', 'fonts/inter-cyrillic-wght-normal.woff2'],
  ['@fontsource-variable/inter/files/inter-latin-ext-wght-normal.woff2', 'fonts/inter-latin-ext-wght-normal.woff2'],
];
for (const [src, dst] of files) {
  const to = join(out, dst);
  mkdirSync(dirname(to), { recursive: true });
  cpSync(join(nm, src), to);
}
console.log(`vendor: ${files.length} файлов → web/vendor`);
