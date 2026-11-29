// Images du README (docs/images/), en français et en anglais, avec les
// données de démo : le widget, la fenêtre Match et une notification posés sur
// un faux bureau, trois fenêtres Match côte à côte, et les réglages.
//   node tools/readme-images.js            (playwright installé par npm)
//   PW=/chemin/playwright-core node tools/readme-images.js
const { chromium } = require(process.env.PW || 'playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', 'src');
const OUT = path.join(__dirname, '..', 'docs', 'images');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml' };

// Faux bureau : un dégradé, et les pages de l'app dans des cadres.
const desk = (frames, w, h) => `<!doctype html><meta charset="utf-8"><style>
  html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden}
  body{background:
    radial-gradient(900px 620px at 14% 10%, #2f5bb7 0%, transparent 62%),
    radial-gradient(820px 700px at 88% 86%, #8a3a86 0%, transparent 60%),
    radial-gradient(600px 500px at 60% 30%, #1d7a8c55 0%, transparent 70%),
    linear-gradient(150deg, #0f1424 0%, #1a2036 48%, #0b0d16 100%)}
  iframe{position:absolute;border:0;border-radius:16px;background:transparent;
    box-shadow:0 30px 80px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.08)}
</style>${frames.map((f) => `<iframe src="${f.src}" style="left:${f.x}px;top:${f.y}px;width:${f.w}px;height:${f.h}px${f.bare ? ';box-shadow:none;border-radius:0' : ''}"></iframe>`).join('')}`;

const SCENES = {
  hero: [1280, 760, [
    { src: '/index.html?demo', x: 70, y: 60, w: 320, h: 640 },
    { src: '/match.html?demo&league=nhl', x: 440, y: 60, w: 400, h: 640 },
    { src: '/toast.html?demo', x: 880, y: 60, w: 340, h: 76, bare: true },
    { src: '/notes.html?demo', x: 880, y: 180, w: 340, h: 520 },
  ]],
  gallery: [1340, 720, [
    { src: '/match.html?demo&league=f1', x: 40, y: 40, w: 400, h: 640 },
    { src: '/match.html?demo&league=skial', x: 470, y: 40, w: 400, h: 640 },
    { src: '/match.html?demo&league=ufc', x: 900, y: 40, w: 400, h: 640 },
  ]],
};

function serve() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = decodeURIComponent(req.url.split('?')[0]);
      const scene = /^\/__desk_(\w+)\.html$/.exec(url);
      if (scene) {
        const [w, h, frames] = SCENES[scene[1]];
        res.writeHead(200, { 'Content-Type': TYPES['.html'] });
        res.end(desk(frames, w, h));
        return;
      }
      const file = path.join(ROOT, url.replace(/^\/+/, '') || 'index.html');
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

(async () => {
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}`;
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  for (const lang of ['fr', 'en']) {
    const shot = async (name, url, w, h, click) => {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1.5, locale: lang === 'en' ? 'en-US' : 'fr-CA' });
      await ctx.addInitScript((l) => {
        try {
          const k = 'sports-counter.prefs.v1';
          localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k) || '{}'), lang: l }));
        } catch { /* rien */ }
      }, lang);
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
      const page = await ctx.newPage();
      await page.goto(base + url);
      await page.waitForTimeout(2200);
      if (click) { await page.click(click); await page.waitForTimeout(1000); }
      const file = path.join(OUT, `${name}-${lang}.png`);
      await page.screenshot({ path: file });
      console.log('✅', path.relative(process.cwd(), file));
      await ctx.close();
    };
    await shot('hero', '/__desk_hero.html', ...SCENES.hero.slice(0, 2));
    await shot('gallery', '/__desk_gallery.html', ...SCENES.gallery.slice(0, 2));
    await shot('settings', '/settings.html?demo', 960, 640, '#navPrefs');
    await shot('calendar', '/settings.html?demo', 960, 640, '#navCalendar');
  }
  await browser.close();
  server.close();
})();
