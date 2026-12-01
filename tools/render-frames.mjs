// Render 4 frame -> PNG overlay dengan lubang foto transparan (difference matte hitam/putih).
// Jalankan: node tools/render-frames.mjs [--offline-fonts]   (butuh: npm i playwright)
import { chromium } from 'playwright';
import fs from 'node:fs'; import path from 'node:path'; import url from 'node:url';
const here = path.dirname(url.fileURLToPath(import.meta.url));
const OUT = path.join(here, '..', 'public', 'assets', 'frames');
const SCALE = 1.5, ROT = { A: 0, B: -2, C: 0, D: 0 };
const offline = process.argv.includes('--offline-fonts');
const fallbackCss = `@font-face{font-family:'Baloo 2';src:url('file:///usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf');font-weight:100 900}
@font-face{font-family:'Plus Jakarta Sans';src:url('file:///usr/share/fonts/truetype/google-fonts/Poppins-Medium.ttf');font-weight:100 500}
@font-face{font-family:'Plus Jakarta Sans';src:url('file:///usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf');font-weight:600 900}
@font-face{font-family:'Caveat';src:url('file:///usr/share/fonts/truetype/google-fonts/Lora-Italic-Variable.ttf')}`;
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const meta = {};
for (const k of ['A', 'B', 'C', 'D']) {
  const page = await browser.newPage({ deviceScaleFactor: SCALE });
  await page.goto('file://' + path.join(here, 'frame-src', k + '.html'), { waitUntil: offline ? 'load' : 'networkidle' });
  if (offline) await page.addStyleTag({ content: fallbackCss });
  await page.evaluate(() => document.fonts.ready);
  const root = await page.evaluateHandle(() => document.querySelector('body > div'));
  const box = await root.evaluate(e => ({ w: e.offsetWidth, h: e.offsetHeight }));
  await page.setViewportSize({ width: box.w, height: box.h });
  // kosongkan isi placeholder lubang, pertahankan dekorasi (pohon, kunang-kunang, badge nomor)
  const holes = await page.evaluate(() => [...document.querySelectorAll('[data-hole]')].map(h => {
    [...h.children].forEach(c => { if (c.tagName === 'P' || (c.tagName === 'DIV' && /gradient/.test(c.getAttribute('style') || '')) ||
      (c.tagName === 'svg' && c.getAttribute('viewBox') === '0 0 360 420')) c.remove(); });
    const r = h.getBoundingClientRect();
    return { cx: r.x + r.width / 2, cy: r.y + r.height / 2, w: h.offsetWidth, h: h.offsetHeight };
  }));
  const shot = async (color) => {
    await page.evaluate(c => document.querySelectorAll('[data-hole]').forEach(h => h.style.background = c), color);
    return (await page.screenshot({ clip: { x: 0, y: 0, width: box.w, height: box.h } })).toString('base64');
  };
  const black = await shot('#000'), white = await shot('#fff');
  const png = await page.evaluate(async ([b, w]) => {
    const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; });
    const [ib, iw] = await Promise.all([load(b), load(w)]);
    const c = document.createElement('canvas'); c.width = ib.width; c.height = ib.height;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(ib, 0, 0); const B = x.getImageData(0, 0, c.width, c.height);
    x.drawImage(iw, 0, 0); const W = x.getImageData(0, 0, c.width, c.height);
    const o = x.createImageData(c.width, c.height);
    for (let i = 0; i < B.data.length; i += 4) {
      let d = 0; for (let j = 0; j < 3; j++) d += W.data[i + j] - B.data[i + j];
      const a = Math.min(1, Math.max(0, 1 - d / 765));
      o.data[i + 3] = Math.round(a * 255);
      for (let j = 0; j < 3; j++) o.data[i + j] = a > 0.004 ? Math.min(255, Math.round(B.data[i + j] / a)) : 0;
    }
    x.putImageData(o, 0, 0); return c.toDataURL('image/png').split(',')[1];
  }, [black, white]);
  fs.writeFileSync(path.join(OUT, k + '.png'), Buffer.from(png, 'base64'));
  meta[k] = { w: box.w, h: box.h, scale: SCALE, holes: holes.map(h => ({ ...h, rot: ROT[k] })) };
  console.log(k, box, holes.length, 'lubang');
  await page.close();
}
fs.writeFileSync(path.join(OUT, 'frames.json'), JSON.stringify(meta, null, 1));
await browser.close();
