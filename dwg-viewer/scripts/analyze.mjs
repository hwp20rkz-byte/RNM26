// CLI: node scripts/analyze.mjs <file.dwg|file.dxf> [--json out.json]
// Разбирает чертёж тем же кодом, что и приложение, и печатает замечания анализатора.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SceneBuilder, sceneExtents } from '../web/js/scene.js';
import { analyze, SEVERITY, CATEGORIES } from '../web/js/analyzer/index.js';

const file = process.argv[2];
if (!file) { console.error('Использование: node scripts/analyze.mjs <файл.dwg> [--json out.json]'); process.exit(1); }
const jsonOut = process.argv.includes('--json') ? process.argv[process.argv.indexOf('--json') + 1] : null;

const pkgDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'node_modules', '@mlightcad', 'libredwg-web');
const { LibreDwg, Dwg_File_Type } = await import(join(pkgDir, 'dist/libredwg-web.js'));
const lib = await LibreDwg.create(join(pkgDir, 'wasm'));
const buf = readFileSync(file);
const dwg = lib.dwg_read_data(buf, /\.dxf$/i.test(file) ? Dwg_File_Type.DXF : Dwg_File_Type.DWG);
if (!dwg) { console.error('Не удалось прочитать файл'); process.exit(2); }
const db = JSON.parse(JSON.stringify(lib.convert(dwg), (k, v) => (v instanceof Uint8Array ? undefined : typeof v === 'bigint' ? Number(v) : v)));
lib.dwg_free(dwg);
const builder = new SceneBuilder(db);
const model = builder.buildModel();
const doc = { db, builder, model, extents: sceneExtents(model) };
const t0 = Date.now();
const res = analyze(doc);
console.log(`Анализ: ${Date.now() - t0} мс, примитивов ${model.length}, замечаний ${res.issues.length}`);
console.log(res.conclusion.verdict);
for (const it of res.issues) {
  console.log(`\n#${it.no} [${SEVERITY[it.severity].label}] [${it.confidence}] (${CATEGORIES[it.category]}) ${it.title}`);
  if (it.bb) console.log(`   область: ${it.bb.map((v) => Math.round(v)).join(', ')}`);
}
if (res.notes.length) console.log('\nПримечания:\n' + res.notes.join('\n'));
console.log('\nСтатистика:', JSON.stringify(res.stats, null, 1));
if (jsonOut) writeFileSync(jsonOut, JSON.stringify(res, null, 1));
