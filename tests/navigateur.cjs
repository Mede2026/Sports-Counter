// Ouvre les pages de l'app en mode démo dans Chromium et signale toute erreur.
//   node tests/navigateur.cjs <chemin de playwright-core> [dossier des captures]
// Il faut playwright-core (npm i playwright-core) et un Chromium installé.
const path = require('path');
const fs = require('fs');
const http = require('http');
const { chromium } = require(process.argv[2] || 'playwright-core');
const OUT = process.argv[3] || '';
const ROOT = path.join(__dirname, '..', 'src');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png' };
const findChrome = () => {
  const base = '/opt/pw-browsers';
  if (!fs.existsSync(base)) return undefined;
  for (const d of fs.readdirSync(base).filter((x) => x.startsWith('chromium-'))) {
    for (const sub of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
      const p = path.join(base, d, sub);
      if (fs.existsSync(p)) return p;
    }
  }
  return undefined;
};
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'text/plain' });
  fs.createReadStream(f).pipe(r);
});
const MAC_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)';
srv.listen(0, '127.0.0.1', async () => {
  const browser = await chromium.launch({ executablePath: findChrome() });
  let failed = 0;
  const pages = [
    ['/index.html?demo&extra', { width: 380, height: 1500 }],
    ['/match.html?demo&league=nhl', { width: 400, height: 640 }],
    ['/match.html?demo&league=f1', { width: 400, height: 640 }],
    ['/match.html?demo&league=skial', { width: 400, height: 640 }],
    ['/settings.html?demo', { width: 900, height: 600 }],
    ['/notes.html?demo', { width: 440, height: 500 }],
    // Version Mac : réglages sans les options propres à Windows.
    ['/settings.html?demo', { width: 900, height: 600 }, MAC_UA],
  ];
  for (const [url, viewport, userAgent] of pages) {
    const ctx = await browser.newContext({ viewport, ...(userAgent ? { userAgent } : {}) });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${srv.address().port}${url}`);
    await page.waitForTimeout(1200);
    if (userAgent === MAC_UA) {
      // Réglages Mac : options Windows absentes.
      const bad = await page.evaluate(() => [
        document.getElementById('wallGroup')?.hidden === false && 'fond d’écran visible',
        document.getElementById('optGlass')?.closest('.pref')?.hidden === false && 'transparence visible',
        [...document.querySelectorAll('#optWidgetMode option')].some((o) => o.value === 'wallpaper') && 'mode fond d’écran',
      ].filter(Boolean));
      errors.push(...bad.map((b) => `Mac : ${b}`));
    }
    if (OUT) await page.screenshot({ path: path.join(OUT, `${url.replace(/[^a-z0-9]+/gi, '_')}${userAgent ? '_mac' : ''}.png`) });
    console.log(`${errors.length ? '❌' : '✅'} ${url}${userAgent ? ' (Mac)' : ''}${errors.length ? `\n   ${errors.join('\n   ')}` : ''}`);
    failed += errors.length ? 1 : 0;
    await ctx.close();
  }
  await browser.close();
  srv.close();
  process.exit(failed ? 1 : 0);
});
