import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSync, transformSync } from 'esbuild';
import { writeCommonFoods } from './build-common-foods.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const web = resolve(root, 'web');
const vendor = resolve(web, 'vendor');
mkdirSync(vendor, { recursive: true });
writeCommonFoods();
// Compilar a sintaxe do controlador global sem executar testes ou código do app.
for (const file of ['performance.js','tools17.js','builder18.js','focus183.js','storage18.js','backup17.js','premium.js','experience.js','navigation15.js','coach.js','review.js','pulse.js', 'personalization.js', 'nutrition-portions.js', 'mobile-fixes.js', 'meal-builder.js', 'workflow-store.js', 'nutrition-workflow.js', 'exercise-toolkit.js', 'load-conventions.js', 'muscle-goals.js', 'progress-quality.js', 'meal-shortcuts.js', 'food-label.js', 'onehand-workout.js', 'recycle-bin.js', 'meal-text.js', 'usability.js', 'food-library.js', 'quick-nutrition.js', 'workout-flow.js', 'movement.js', 'weight-projection.js', 'lan-protocol.js', 'lan-sync.js', 'companion-features.js']) {
  transformSync(readFileSync(resolve(web, file), 'utf8'), { loader: 'js', target: 'es2020', sourcefile: file });
}
for (const [index, script] of [...readFileSync(resolve(web, 'index.html'), 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].entries()) {
  transformSync(script[1], { loader: 'js', target: 'es2020', sourcefile: `index-inline-${index}.js` });
}
for (const file of ['training-mobile.js', 'weight-page.js', 'activity.js', 'nutrition-diary.js']) {
  transformSync(readFileSync(resolve(web, file), 'utf8'), { loader: 'js', target: 'es2020', sourcefile: file });
}

buildSync({
  entryPoints:[resolve(root, 'src/native-bridge.js')],
  bundle:true,
  format:'iife',
  target:'es2020',
  outfile:resolve(web, 'native-bridge.js'),
  minify:true,
  logLevel:'info'
});

const vendors = [
  [resolve(root,'node_modules/chart.js/dist/chart.umd.js'), resolve(vendor,'chart.umd.js')],
  [resolve(root,'node_modules/jspdf/dist/jspdf.umd.min.js'), resolve(vendor,'jspdf.umd.min.js')],
  [resolve(root,'node_modules/qrcode-generator/qrcode.js'), resolve(vendor,'qrcode.min.js')],
];
for (const [src,dst] of vendors) copyFileSync(src,dst);

const v = readFileSync(resolve(root, 'VERSION'), 'utf8').trim();
writeFileSync(resolve(web, 'VERSION'), v + '\n');
copyFileSync(resolve(root, 'BUILD.json'), resolve(web, 'BUILD.json'));
console.log(`Web preparado: TreinoApp ${v} com dependências locais/offline.`);
