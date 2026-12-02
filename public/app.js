(() => {
const CFG = window.ALERTFOREST, $ = (s) => document.querySelector(s), sleep = (ms) => new Promise(r => setTimeout(r, ms));
const NAMES = { A: ['Landscape Hutan', 'Landscape', 'Landscape · 3:2'], B: ['Polaroid Ranger', 'Polaroid', 'Portrait · 4:5'],
  C: ['Poster Siaga', 'Poster', 'Square · 1:1'], D: ['Photo Strip', 'Photo Strip', '3 foto · 2:6'] };
const S = { frame: 'A', meta: null, overlays: {}, shots: [], stream: null, busy: false, blob: null, timers: [], id: null, session: 0 };

/* ---------- skala layar ---------- */
function fit() { const s = Math.min(innerWidth / 1440, innerHeight / 900);
  $('#stage').style.transform = `translate(${(innerWidth - 1440 * s) / 2}px,${(innerHeight - 900 * s) / 2}px) scale(${s})`; }
addEventListener('resize', fit); fit();

/* ---------- navigasi ---------- */
const clearTimers = () => { S.timers.forEach(t => { clearInterval(t); clearTimeout(t); }); S.timers = []; };
function go(name) {
  S.session++; clearTimers();
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === 's-' + name));
  if (name === 'main') { reset(); stopCam(); }
  if (name === 'camera') enterCamera();
  if (name === 'thanks') { stopCam(); countdownText('#th-secs', CFG.THANKS_SECONDS, () => go('main')); }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
function reset() { S.shots = []; S.blob = null; S.id = null; S.busy = false; $('#thumbs').innerHTML = ''; }
function countdownText(sel, n, done, bar) { const el = $(sel); el.textContent = n; let left = n;
  if (bar) { bar.style.transition = 'none'; bar.style.width = '100%'; void bar.offsetWidth; bar.style.transition = ''; }
  const t = setInterval(() => { left--; el.textContent = left; if (bar) bar.style.width = (left / n * 100) + '%';
    if (left <= 0) { clearInterval(t); done(); } }, 1000); S.timers.push(t); }

/* ---------- audio kecil (opsional) ---------- */
let actx; function beep(f = 660, d = .09, v = .06) { try { actx = actx || new AudioContext(); const o = actx.createOscillator(), g = actx.createGain();
  o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + d); } catch (e) {} }

/* ---------- frame ---------- */
async function loadFrames() {
  S.meta = await (await fetch('assets/frames/frames.json')).json();
  await Promise.all(Object.keys(S.meta).map(k => new Promise((res, rej) => { const i = new Image(); i.onload = res; i.onerror = rej;
    i.src = `assets/frames/${k}.png`; S.overlays[k] = i; })));
  const wrap = $('#cards'); wrap.innerHTML = '';
  Object.keys(S.meta).forEach(k => { const m = S.meta[k], sc = Math.min(240 / m.w, 290 / m.h);
    const c = document.createElement('button'); c.className = 'card'; c.dataset.k = k;
    c.innerHTML = `<div class="thumb"><div style="width:${m.w * sc}px;height:${m.h * sc}px"><img src="assets/frames/${k}.png" alt=""></div></div>
      <h3>${NAMES[k][0]}</h3><span class="chip">${NAMES[k][2]}</span><span class="tick">✓</span>`;
    c.onclick = () => pick(k); wrap.appendChild(c); });
  pick('A');
}
function pick(k) { S.frame = k; document.querySelectorAll('.card').forEach(c => c.classList.toggle('sel', c.dataset.k === k));
  $('#frame-name').textContent = NAMES[k][1]; }
$('#btn-use').onclick = () => go('camera');

/* ---------- balik kamera (jika kamera/driver sudah memirror sendiri) ---------- */
S.flip = (() => { try { const v = localStorage.getItem('af_flip'); if (v !== null) return v === '1'; } catch (e) {} return !!CFG.FLIP_CAMERA; })();
function applyFlip() { $('#video').style.setProperty('--sx', S.flip ? -1 : 1); $('#btn-flip').classList.toggle('on', S.flip);
  $('#btn-flip').textContent = S.flip ? '⇋ Dibalik — klik untuk normal' : '⇋ Balik kamera'; }
function toggleFlip() { if (S.busy) return; S.flip = !S.flip; try { localStorage.setItem('af_flip', S.flip ? '1' : '0'); } catch (e) {} applyFlip(); }
$('#btn-flip').onclick = toggleFlip; applyFlip();
addEventListener('keydown', e => { if ((e.key === 'm' || e.key === 'M') && $('#s-camera').classList.contains('active')) toggleFlip(); });

/* ---------- kamera ---------- */
async function startCam() {
  if (S.stream) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw Object.assign(new Error('no-api'), { name: 'NoApi' });
  S.stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1920 }, height: { ideal: 1080 }, facingMode: 'user' }, audio: false });
  const v = $('#video'); v.srcObject = S.stream; await v.play().catch(() => {});
  if (!v.videoWidth) await new Promise(r => v.addEventListener('loadedmetadata', r, { once: true }));
}
function stopCam() { if (S.stream) { S.stream.getTracks().forEach(t => t.stop()); S.stream = null; $('#video').srcObject = null; } }
const MINI = 0.22;
function sizeLive() { // A/B/C: tampilan live = frame lengkap (video persis di lubang foto). D: lubang foto + mini strip
  const m = S.meta[S.frame], l = $('#live'), v = $('#video'), ov = $('#live-ov'), strip = m.holes.length > 1, h0 = m.holes[0];
  l.classList.toggle('framed', !strip); l.classList.toggle('holeonly', strip); ov.hidden = strip;
  if (strip) { const r = h0.w / h0.h; let w = 1100, ht = w / r; if (ht > 590) { ht = 590; w = ht * r; }
    l.style.width = w + 'px'; l.style.height = ht + 'px';
    Object.assign(v.style, { left: '0', top: '0', width: '100%', height: '100%' }); v.style.setProperty('--rot', '0deg'); }
  else { const k = Math.min(1150 / m.w, 600 / m.h), w = (h0.w + 8) * k, ht = (h0.h + 8) * k;   // sama persis dengan compose()
    l.style.width = m.w * k + 'px'; l.style.height = m.h * k + 'px'; ov.src = S.overlays[S.frame].src;
    Object.assign(v.style, { left: h0.cx * k - w / 2 + 'px', top: h0.cy * k - ht / 2 + 'px', width: w + 'px', height: ht + 'px' });
    v.style.setProperty('--rot', h0.rot + 'deg'); }
  // maskot & strip mini
  const t = $('#thumbs'), mas = $('#cam-mascot'), bub = $('#cam-bubble'); t.innerHTML = ''; t.classList.toggle('on', strip);
  Object.assign(mas.style, strip ? { left: '1200px', top: '600px', height: '270px' } : { left: '1170px', top: '350px', height: '340px' });
  Object.assign(bub.style, strip ? { left: '1190px', top: '520px' } : { left: '1210px', top: '270px' });
  if (strip) { m.holes.forEach((h, i) => { const s = document.createElement('div'); s.className = 'slot' + (i ? '' : ' cur');
      Object.assign(s.style, { left: (h.cx - h.w / 2) * MINI + 'px', top: (h.cy - h.h / 2) * MINI + 'px', width: h.w * MINI + 'px', height: h.h * MINI + 'px' }); t.appendChild(s); });
    const o = document.createElement('img'); o.className = 'ovl'; o.src = S.overlays[S.frame].src; t.appendChild(o); } }
function miniShot(i, canvas) { const s = $('#thumbs').querySelectorAll('.slot'); if (!s[i]) return; const im = new Image(); im.src = canvas.toDataURL('image/jpeg', .6);
  s[i].innerHTML = ''; s[i].appendChild(im); s.forEach((e, k) => e.classList.toggle('cur', k === i + 1)); }
function setCamUi(mode) { // 'ready' | 'busy'
  $('#cam-bar').style.visibility = mode === 'ready' ? 'visible' : 'hidden';
  $('#cd').hidden = $('#cd-dim').hidden = mode !== 'count'; }
async function enterCamera() {
  const my = S.session; S.shots = []; sizeLive(); applyFlip(); setCamUi('ready');
  $('#cekrek').hidden = true; mascot('pose', 'Senyum lebar ya, siap-siap!');
  const n = S.meta[S.frame].holes.length; const sc = $('#shot-count'); sc.hidden = n < 2; sc.textContent = `Foto 1 dari ${n}`;
  try { await startCam(); } catch (e) { if (my === S.session) showError(e); return; }
  if (my === S.session) { const t = setTimeout(() => go('main'), 180000); S.timers.push(t); } // sepi 3 menit -> awal
}
function mascot(v, text) { $('#cam-mascot').src = `assets/mascot/${v}.png`; const b = $('#cam-bubble'); b.textContent = text; }
function showError(e) {
  const m = { NotAllowedError: ['Izin kamera belum diberikan', 'Klik ikon kamera di address bar browser, pilih "Izinkan", lalu coba lagi.'],
    NotFoundError: ['Ups, kameranya belum terdeteksi', 'Pastikan kamera laptop menyala dan tidak dipakai aplikasi lain, lalu coba lagi.'],
    NotReadableError: ['Kamera sedang dipakai aplikasi lain', 'Tutup aplikasi yang memakai kamera (Zoom, Meet, dll) lalu coba lagi.'],
    NoApi: ['Browser belum mendukung kamera', 'Buka lewat Chrome/Edge dan pastikan alamatnya localhost atau https.'] }[e.name] ||
    ['Ups, kameranya bermasalah', 'Pastikan kamera laptop menyala dan izin kamera di browser sudah diberikan, lalu coba lagi.'];
  $('#err-title').textContent = m[0]; $('#err-msg').textContent = m[1]; go('error'); }
$('#btn-err-retry').onclick = () => go('camera');

/* ---------- ambil foto ---------- */
function snap() { const v = $('#video'), c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
  const x = c.getContext('2d'); if (S.flip) { x.translate(c.width, 0); x.scale(-1, 1); }   // normal: digambar apa adanya (tanpa mirror)
  x.drawImage(v, 0, 0); return c; }
async function runCountdown(my) {
  const N = CFG.COUNTDOWN_SECONDS, num = $('#cd-num'), arc = $('#cd-arc'), dots = $('#cd-dots');
  dots.innerHTML = '<i></i>'.repeat(N); setCamUi('count'); mascot('countdown', 'Tahan pose terbaikmu!');
  for (let n = N; n >= 1; n--) { if (my !== S.session) return false;
    num.textContent = n; num.classList.remove('pop'); void num.offsetWidth; num.classList.add('pop');
    arc.style.transition = 'none'; arc.style.strokeDashoffset = 879.6 * (1 - (N - n) / N); void arc.getBoundingClientRect(); arc.style.transition = '';
    arc.style.strokeDashoffset = 879.6 * (1 - (N - n + 1) / N);
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i < n)); beep(n === 1 ? 880 : 520); await sleep(1000); }
  return my === S.session; }
async function shoot() {
  if (S.busy || !S.stream) return; S.busy = true; const my = S.session, holes = S.meta[S.frame].holes.length;
  S.shots = []; sizeLive(); clearTimers();
  for (let i = 0; i < holes; i++) {
    $('#shot-count').textContent = `Foto ${i + 1} dari ${holes}`;
    if (!(await runCountdown(my))) return;
    const shot = snap(); S.shots.push(shot); beep(1200, .18, .1);
    setCamUi('flash'); const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
    $('#cekrek').hidden = false; mascot('cekrek', 'Cekrek! Kece banget!');
    if (holes > 1) miniShot(i, shot);
    await sleep(i < holes - 1 ? 1500 : 1100); if (my !== S.session) return; $('#cekrek').hidden = true; }
  const blob = await compose(); if (my !== S.session) return;
  S.blob = blob; $('#prev-img').src = URL.createObjectURL(blob); S.busy = false; go('preview'); }
$('#btn-shutter').onclick = shoot;
addEventListener('keydown', e => { if ((e.code === 'Space' || e.code === 'Enter') && $('#s-camera').classList.contains('active')) { e.preventDefault(); shoot(); } });
$('#btn-retake').onclick = () => go('camera');

/* ---------- gabung foto + frame ---------- */
function compose() {
  const m = S.meta[S.frame], sc = m.scale, cv = $('#work'); cv.width = Math.round(m.w * sc); cv.height = Math.round(m.h * sc);
  const x = cv.getContext('2d'); x.fillStyle = '#163322'; x.fillRect(0, 0, cv.width, cv.height);
  m.holes.forEach((h, i) => { const p = S.shots[i]; x.save(); x.translate(h.cx * sc, h.cy * sc); x.rotate(h.rot * Math.PI / 180);
    const w = (h.w + 8) * sc, ht = (h.h + 8) * sc, k = Math.max(w / p.width, ht / p.height), dw = p.width * k, dh = p.height * k;
    x.drawImage(p, -dw / 2, -dh / 2, dw, dh); x.restore(); });
  x.drawImage(S.overlays[S.frame], 0, 0, cv.width, cv.height);
  return new Promise(r => cv.toBlob(r, 'image/jpeg', 0.9)); }

/* ---------- upload Supabase + QR ---------- */
const configured = () => CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY;
const newId = () => { const d = new Date(), p = n => String(n).padStart(2, '0'), a = new Uint8Array(5); crypto.getRandomValues(a);
  return `af-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${[...a].map(b => b.toString(16).padStart(2, '0')).join('')}`; };
const photoUrl = id => `${CFG.SUPABASE_URL}/storage/v1/object/public/${CFG.BUCKET}/${id}.jpg`;
const shareUrl = id => CFG.VIEWER_URL ? `${CFG.VIEWER_URL}${CFG.VIEWER_URL.includes('?') ? '&' : '?'}id=${id}` : photoUrl(id);
async function upload(id, blob) {
  for (let a = 1; a <= 3; a++) { try { const ac = new AbortController(), t = setTimeout(() => ac.abort(), 25000);
    const r = await fetch(`${CFG.SUPABASE_URL}/storage/v1/object/${CFG.BUCKET}/${id}.jpg`, { method: 'POST', signal: ac.signal,
      headers: { apikey: CFG.SUPABASE_ANON_KEY, Authorization: `Bearer ${CFG.SUPABASE_ANON_KEY}`, 'Content-Type': 'image/jpeg', 'x-upsert': 'false' }, body: blob });
    clearTimeout(t); if (r.ok) return; if (r.status === 409) return; throw new Error('HTTP ' + r.status + ' ' + (await r.text()).slice(0, 120));
  } catch (e) { if (a === 3) throw e; await sleep(800 * a); } } }
function setStatus(t, cls) { const s = $('#up-status'); s.textContent = t; s.className = 'status ' + (cls || ''); }
async function startUpload() {
  const my = S.session, id = S.id; setStatus('Mengunggah foto…'); $('#btn-retry').hidden = true;
  if (!configured()) { setStatus('Mode demo: Supabase belum diisi di config.js', 'bad'); return; }
  try { await upload(id, S.blob); if (my === S.session) setStatus('✓ Foto siap, silakan scan!', 'ok'); }
  catch (e) { console.error(e); if (my === S.session) { setStatus('Gagal mengunggah (cek internet)', 'bad'); $('#btn-retry').hidden = false; } } }
$('#btn-retry').onclick = startUpload;
$('#btn-use-photo').onclick = () => { S.id = newId(); go('qr'); 
  $('#qr-img').src = $('#prev-img').src; $('#qr-svg').innerHTML = QR.toSvg(configured() ? shareUrl(S.id) : 'https://alertforest.example/demo');
  countdownText('#qr-secs', CFG.QR_SECONDS, () => go('thanks'), $('#qr-bar')); startUpload(); };

/* ---------- layar penuh ---------- */
const fsEl = document.documentElement;
const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function toggleFs() { try { if (isFs()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  else (fsEl.requestFullscreen || fsEl.webkitRequestFullscreen).call(fsEl); } catch (e) {} }
['fullscreenchange', 'webkitfullscreenchange'].forEach(ev => document.addEventListener(ev, () => { document.body.classList.toggle('is-fs', isFs()); fit(); }));
$('#btn-fs').onclick = (e) => { e.stopPropagation(); toggleFs(); };
addEventListener('keydown', e => { if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey) toggleFs(); });
// klik pertama di mana saja otomatis masuk layar penuh (browser mewajibkan ada klik dulu)
if (CFG.AUTO_FULLSCREEN !== false) document.addEventListener('click', function once(e) { if (e.target.closest('#btn-fs')) return;
  document.removeEventListener('click', once); if (!isFs()) toggleFs(); });

/* ---------- mulai ---------- */
loadFrames().catch(e => { console.error(e); alert('Gagal memuat frame: ' + e.message); });
window.__af = { S, go, pick, snap };   // untuk pengujian
})();
