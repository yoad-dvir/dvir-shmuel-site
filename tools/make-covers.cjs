// יוצר את איורי הבלוג התלת־ממדיים אל src/static/covers. מריצים: node tools/make-covers.cjs [שם-איור ...]
const { chromium } = require('playwright');
const esbuild = require('esbuild');
const fs = require('fs'), path = require('path');
const PALETTE = { helmet: 'blue', training: 'mint', building: 'warm', ladder: 'blue', plan: 'peach', survey: 'lilac', folder: 'warm', alert: 'mint', shield: 'lilac', users: 'peach', hook: 'lilac', sun: 'blue', forklift: 'blue', barrel: 'peach', medkit: 'warm', earmuffs: 'blue', bolt: 'lilac', tank: 'warm', scaffold: 'blue', gavel: 'lilac', medical: 'mint', contractors: 'peach', youth: 'warm', harness: 'mint', extinguisher: 'blue', desk: 'lilac', racks: 'warm', siren: 'mint' };
(async () => {
  const js = (await esbuild.build({ entryPoints: [path.join(__dirname, 'covers-entry.js')], bundle: true, format: 'iife', write: false, logLevel: 'warning' })).outputFiles[0].text;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERROR', e.message));
  await p.setContent('<html><body></body></html>'); await p.addScriptTag({ content: js });
  const ids = process.argv.length > 2 ? process.argv.slice(2) : await p.evaluate(() => window.coverIds);
  for (const id of ids) {
    const url = await p.evaluate(([i, pal]) => window.renderCover(i, pal), [id, PALETTE[id] || 'blue']);
    const buf = Buffer.from(url.split(',')[1], 'base64');
    fs.writeFileSync(path.join(__dirname, '../src/static/covers', id + '.webp'), buf);
    console.log(id, Math.round(buf.length / 1024) + 'KB');
  }
  await b.close();
})();
