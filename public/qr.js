// Generator QR kecil tanpa dependensi (mode byte, koreksi error L, versi 1-10).
(function (g) {
  const EXP = new Array(512), LOG = new Array(256);
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
  function rsGen(n) { let p = [1]; for (let i = 0; i < n; i++) { const q = new Array(p.length + 1).fill(0);
    for (let j = 0; j < p.length; j++) { q[j] ^= p[j]; q[j + 1] ^= mul(p[j], EXP[i]); } p = q; } return p; }
  function rsEnc(data, n) { const gen = rsGen(n), r = new Array(n).fill(0);
    for (const d of data) { const f = d ^ r.shift(); r.push(0); if (f) for (let i = 0; i < n; i++) r[i] ^= mul(gen[i + 1], f); } return r; }
  // [kodeword total, ec per blok, jumlah blok]
  const VER = [null, [26, 7, 1], [44, 10, 1], [70, 15, 1], [100, 20, 1], [134, 26, 1], [172, 18, 2], [196, 20, 2], [242, 24, 2], [292, 30, 2], [346, 18, 4]];
  const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  const bch = (v, gen, bits) => { let r = v << bits; const gl = gen.toString(2).length;
    for (let i = r.toString(2).length; i >= gl; i--) if ((r >> (i - 1)) & 1) r ^= gen << (i - gl); return (v << bits) | r; };
  function make(text) {
    const bytes = Array.from(new TextEncoder().encode(text));
    let ver = 0; for (let v = 1; v <= 10; v++) { const [tot, ec, nb] = VER[v]; if (bytes.length + 2 <= tot - ec * nb) { ver = v; break; } }
    if (!ver) throw new Error('Teks terlalu panjang untuk QR');
    const [tot, ecn, nb] = VER[ver], dataCw = tot - ecn * nb, size = 17 + ver * 4;
    const bits = []; const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1); };
    put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); bytes.forEach(b => put(b, 8));
    put(0, Math.min(4, dataCw * 8 - bits.length)); while (bits.length % 8) bits.push(0);
    const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (let p = 0; cw.length < dataCw; p ^= 1) cw.push(p ? 0x11 : 0xec);
    // bagi blok + interleave
    const base = Math.floor(dataCw / nb), extra = dataCw % nb, blocks = []; let o = 0;
    for (let b = 0; b < nb; b++) { const n = base + (b >= nb - extra ? 1 : 0); const d = cw.slice(o, o + n); o += n; blocks.push([d, rsEnc(d, ecn)]); }
    const out = []; const maxd = base + (extra ? 1 : 0);
    for (let i = 0; i < maxd; i++) blocks.forEach(([d]) => { if (i < d.length) out.push(d[i]); });
    for (let i = 0; i < ecn; i++) blocks.forEach(([, e]) => out.push(e[i]));
    const m = Array.from({ length: size }, () => new Array(size).fill(null));
    const set = (r, c, v) => { if (r >= 0 && c >= 0 && r < size && c < size) m[r][c] = v; };
    const finder = (r, c) => { for (let i = -1; i <= 7; i++) for (let j = -1; j <= 7; j++) {
      const on = i >= 0 && i <= 6 && j >= 0 && j <= 6 && (i === 0 || i === 6 || j === 0 || j === 6 || (i >= 2 && i <= 4 && j >= 2 && j <= 4)); set(r + i, c + j, on ? 1 : 0); } };
    finder(0, 0); finder(0, size - 7); finder(size - 7, 0);
    for (let i = 8; i < size - 8; i++) { set(6, i, i % 2 ? 0 : 1); set(i, 6, i % 2 ? 0 : 1); }
    const al = ALIGN[ver], last = al[al.length - 1]; al.forEach(r => al.forEach(c => { if ((r === 6 && (c === 6 || c === last)) || (c === 6 && r === last)) return;
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) set(r + i, c + j, Math.max(Math.abs(i), Math.abs(j)) !== 1 ? 1 : 0); }));
    set(size - 8, 8, 1);
    const reserved = m.map(r => r.map(v => v !== null));
    for (let i = 0; i < 9; i++) { reserved[8][i] = reserved[i][8] = true; }
    for (let i = 0; i < 8; i++) { reserved[8][size - 1 - i] = true; reserved[size - 1 - i][8] = true; }
    if (ver >= 7) for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { reserved[i][size - 11 + j] = true; reserved[size - 11 + j][i] = true; }
    // tempatkan data zig-zag
    const db = []; out.forEach(b => { for (let i = 7; i >= 0; i--) db.push((b >> i) & 1); });
    let k = 0, up = true;
    for (let c = size - 1; c > 0; c -= 2) { if (c === 6) c--;
      for (let n = 0; n < size; n++) { const r = up ? size - 1 - n : n;
        for (let d = 0; d < 2; d++) { const cc = c - d; if (!reserved[r][cc] && m[r][cc] === null) m[r][cc] = k < db.length ? db[k++] : 0; } }
      up = !up; }
    const masks = [(r, c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0, (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
      (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0];
    const build = (mk) => {
      const q = m.map(r => r.slice());
      for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (!reserved[r][c] && masks[mk](r, c)) q[r][c] ^= 1;
      const f = bch((1 << 3) | mk, 0x537, 10) ^ 0x5412; // level L = 01
      const fb = i => (f >> i) & 1;
      for (let i = 0; i < 6; i++) { q[i][8] = fb(i); q[8][size - 1 - i] = fb(i); }
      q[7][8] = fb(6); q[8][size - 7] = fb(6); q[8][8] = fb(7); q[size - 7][8] = fb(7); q[8][7] = fb(8); q[size - 8][8] = 1; q[8][size - 8] = fb(7);
      for (let i = 9; i < 15; i++) { q[8][14 - i] = fb(i); q[size - 15 + i][8] = fb(i); }
      q[8][size - 8] = fb(7); q[size - 8][8] = 1;
      if (ver >= 7) { const v = bch(ver, 0x1f25, 12); for (let i = 0; i < 18; i++) { const b = (v >> i) & 1, r = Math.floor(i / 3), c = i % 3; q[r][size - 11 + c] = b; q[size - 11 + c][r] = b; } }
      return q; };
    const pen = q => { let s = 0;
      for (let t = 0; t < 2; t++) for (let a = 0; a < size; a++) { let run = 1; for (let b = 1; b < size; b++) { const x = t ? q[b][a] : q[a][b], y = t ? q[b - 1][a] : q[a][b - 1];
        if (x === y) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else run = 1; } }
      for (let r = 0; r < size - 1; r++) for (let c = 0; c < size - 1; c++) if (q[r][c] === q[r][c + 1] && q[r][c] === q[r + 1][c] && q[r][c] === q[r + 1][c + 1]) s += 3;
      let dark = 0; q.forEach(r => r.forEach(v => dark += v)); s += Math.floor(Math.abs(dark * 100 / (size * size) - 50) / 5) * 10; return s; };
    let best = null, bs = 1e9; for (let mk = 0; mk < 8; mk++) { const q = build(mk), s = pen(q); if (s < bs) { bs = s; best = q; } }
    return best;
  }
  g.QR = { make, toSvg(text, { margin = 4, dark = '#163322', light = '#ffffff' } = {}) {
    const q = make(text), n = q.length + margin * 2; let p = '';
    q.forEach((row, r) => row.forEach((v, c) => { if (v) p += `M${c + margin} ${r + margin}h1v1h-1z`; }));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="${light}"/><path d="${p}" fill="${dark}"/></svg>`; } };
})(typeof window !== 'undefined' ? window : globalThis);
