import { chromium } from 'playwright'; import fs from 'node:fs';
const OUT = process.argv[2] || '/tmp/e2e'; fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['camera'] }); const p = await ctx.newPage();
const logs = []; p.on('console', m => m.type() === 'error' && logs.push(m.text())); p.on('pageerror', e => logs.push('PAGEERR ' + e.message));
const uploads = [];
await p.route('**/storage/v1/object/photos/**', async r => { uploads.push({ url: r.request().url(), h: r.request().headers(), n: r.request().postDataBuffer()?.length }); fs.writeFileSync(`${OUT}/up${uploads.length}.jpg`, r.request().postDataBuffer()); await r.fulfill({ status: 200, body: '{}' }); });
await p.addInitScript(() => { window.ALERTFOREST_OVERRIDE = 1; });
await p.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: `window.ALERTFOREST={SUPABASE_URL:'https://demo.supabase.co',SUPABASE_ANON_KEY:'anon123',BUCKET:'photos',VIEWER_URL:'',COUNTDOWN_SECONDS:${process.env.CD || 5},QR_SECONDS:60,THANKS_SECONDS:10}` }));
await p.goto('http://localhost:8765/index.html'); await p.waitForSelector('.card',{state:'attached'});
const shot = n => p.screenshot({ path: `${OUT}/${n}.png` });
await shot('1-main'); await p.click('[data-go=pick]'); await p.waitForTimeout(500); await shot('2-pick');
for (const k of (process.env.FRAMES || 'A,D').split(',')) {
  await p.goto('http://localhost:8765/index.html'); await p.waitForSelector('.card',{state:'attached'}); await p.click('[data-go=pick]'); await p.click(`.card[data-k=${k}]`); await p.click('#btn-use');
  await p.waitForTimeout(1200); await shot(`3-camera-${k}`);
  await p.click('#btn-shutter'); await p.waitForTimeout(2300); await shot(`4-countdown-${k}`);
  await p.waitForSelector('#s-preview.active', { timeout: 60000 }); await p.waitForTimeout(500); await shot(`5-preview-${k}`);
  await p.click('#btn-use-photo'); await p.waitForTimeout(1500); await shot(`6-qr-${k}`);
  if (k === 'A') { const svg = await p.$eval('#qr-svg', e => e.innerHTML); fs.writeFileSync(`${OUT}/qr.svg`, svg); }
  await p.click('#s-qr [data-go=thanks]'); await p.waitForTimeout(500); await shot(`7-thanks-${k}`);
}
console.log(JSON.stringify({ uploads: uploads.map(u => ({ url: u.url, n: u.n, auth: u.h.authorization, ct: u.h['content-type'] })), errors: logs }, null, 1));
await b.close();
