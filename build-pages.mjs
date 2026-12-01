import {build} from 'esbuild';
import {copyFile,mkdir,readFile,writeFile} from 'node:fs/promises';

await mkdir('docs',{recursive:true});
const source = await readFile('public/index.html','utf8');
const html = source.replace('href="/style.css"','href="./style.css"')
  .replace('src="/app.js"','src="./app.js"')
  .replace('Loading extraction mode…','Private by design · On-device AI');
await Promise.all([
  writeFile('docs/index.html',html),
  writeFile('docs/.nojekyll',''),
  copyFile('public/style.css','docs/style.css'),
  copyFile('node_modules/wink-naive-bayes-text-classifier/LICENSE','docs/WINK-LICENSE.txt'),
  copyFile('node_modules/wink-helpers/LICENSE','docs/WINK-HELPERS-LICENSE.txt'),
  build({entryPoints:['public/app.js'],outfile:'docs/app.js',bundle:true,format:'esm',minify:true,
    define:{TRACEHANDOFF_STATIC:'true'},legalComments:'linked'})
]);
