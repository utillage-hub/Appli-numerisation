  /* Traitement d'image, sans écran : mêmes fonctions dans le téléphone, la démo et les essais.
     Une image = { w, h, d } avec d en RVBA. Un cadre = quatre coins [x, y] : haut gauche, haut droit, bas droit, bas gauche.
     Parti de l'éditeur photo de Mes comptes (detectQuad, warp, seuil de Bradley), revu pour les fonds clairs et les ombres. */
  const Image2 = (w, h) => ({ w, h, d: new Uint8ClampedArray(w * h * 4) });
  const borne = (v, a, b) => v < a ? a : v > b ? b : v;

  function reduire(im, max) {   // moyenne par blocs : gomme le grain, qui ferait de faux bords
    const k = Math.min(1, max / Math.max(im.w, im.h)), w = Math.max(8, Math.round(im.w * k)), h = Math.max(8, Math.round(im.h * k)), r = new Float32Array(w * h * 3), d = im.d;
    const pas = Math.max(1, Math.floor(1 / k / 3));   // trois relevés par bloc et par sens suffisent
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const x0 = Math.floor(x * im.w / w), x1 = Math.max(x0 + 1, Math.floor((x + 1) * im.w / w)), y0 = Math.floor(y * im.h / h), y1 = Math.max(y0 + 1, Math.floor((y + 1) * im.h / h));
      let a = 0, b = 0, c = 0, n = 0; for (let j = y0; j < y1; j += pas) for (let i = x0; i < x1; i += pas) { const p = (j * im.w + i) * 4; a += d[p]; b += d[p + 1]; c += d[p + 2]; n++; }
      const q = (y * w + x) * 3; r[q] = a / n; r[q + 1] = b / n; r[q + 2] = c / n;
    }
    return { w, h, d: r, k: w / im.w };
  }
  function flouBoite(s, w, h, r) {   // deux passages en somme glissante
    const t = new Float32Array(s.length), o = new Float32Array(s.length);
    for (let y = 0; y < h; y++) { let a = 0, n = 0; const l = y * w; for (let x = -r; x < w; x++) { if (x + r < w) { a += s[l + x + r]; n++; } if (x - r - 1 >= 0) { a -= s[l + x - r - 1]; n--; } if (x >= 0) t[l + x] = a / n; } }
    for (let x = 0; x < w; x++) { let a = 0, n = 0; for (let y = -r; y < h; y++) { if (y + r < h) { a += t[(y + r) * w + x]; n++; } if (y - r - 1 >= 0) { a -= t[(y - r - 1) * w + x]; n--; } if (y >= 0) o[y * w + x] = a / n; } }
    return o;
  }
  function otsu(v) {
    let max = 1; for (let i = 0; i < v.length; i++) if (v[i] > max) max = v[i];
    const H = new Float64Array(256), n = v.length; for (let i = 0; i < n; i++) H[Math.min(255, v[i] / max * 255 | 0)]++;
    let s = 0, sB = 0, wB = 0, best = 0, t = 128; for (let i = 0; i < 256; i++) s += i * H[i];
    for (let i = 0; i < 256; i++) { wB += H[i]; if (!wB) continue; const wF = n - wB; if (!wF) break; sB += i * H[i]; const q = wB * wF * Math.pow(sB / wB - (s - sB) / wF, 2); if (q > best) { best = q; t = i; } }
    return (t + .5) * max / 255;
  }

  /* Plus grande zone au-dessus du seuil, puis son enveloppe convexe. */
  function zone(v, w, h, seuil) {
    const vu = new Uint8Array(w * h), pile = new Int32Array(w * h); let best = null, bestN = 0;
    for (let i = 0; i < w * h; i++) {
      if (vu[i] || v[i] <= seuil) continue; let n = 0, s = 0; const mn = new Int16Array(h).fill(w), mx = new Int16Array(h).fill(-1); pile[s++] = i; vu[i] = 1;
      while (s) { const p = pile[--s], x = p % w, y = (p / w) | 0; n++; if (x < mn[y]) mn[y] = x; if (x > mx[y]) mx[y] = x;
        if (x > 0 && !vu[p - 1] && v[p - 1] > seuil) { vu[p - 1] = 1; pile[s++] = p - 1; } if (x < w - 1 && !vu[p + 1] && v[p + 1] > seuil) { vu[p + 1] = 1; pile[s++] = p + 1; }
        if (y > 0 && !vu[p - w] && v[p - w] > seuil) { vu[p - w] = 1; pile[s++] = p - w; } if (y < h - 1 && !vu[p + w] && v[p + w] > seuil) { vu[p + w] = 1; pile[s++] = p + w; } }
      if (n > bestN) { bestN = n; best = [mn, mx]; }
    }
    if (!best || bestN < w * h * .06) return null;
    const pts = []; for (let y = 0; y < h; y++) if (best[1][y] >= 0) { pts.push([best[0][y], y]); pts.push([best[1][y] + 1, y]); pts.push([best[0][y], y + 1]); pts.push([best[1][y] + 1, y + 1]); }
    return enveloppe(pts);
  }
  const croix = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  function enveloppe(p) {
    p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const demi = l => { const r = []; l.forEach(q => { while (r.length > 1 && croix(r[r.length - 2], r[r.length - 1], q) <= 0) r.pop(); r.push(q); }); r.pop(); return r; };
    return demi(p).concat(demi(p.slice().reverse()));
  }
  const aire = q => { let s = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; s += a[0] * b[1] - a[1] * b[0]; } return Math.abs(s / 2); };
  function inter(a, b, c, d) { const x = (a[0] - b[0]) * (c[1] - d[1]) - (a[1] - b[1]) * (c[0] - d[0]); if (Math.abs(x) < 1e-9) return null; const p = a[0] * b[1] - a[1] * b[0], q = c[0] * d[1] - c[1] * d[0]; return [(p * (c[0] - d[0]) - (a[0] - b[0]) * q) / x, (p * (c[1] - d[1]) - (a[1] - b[1]) * q) / x]; }
  /* Enveloppe → quatre côtés : on retire à chaque fois le côté dont la disparition ajoute le moins de surface. Un coin corné ou caché par un doigt est ainsi reconstitué. */
  function quatreCotes(p) {
    p = p.slice(); let garde = 400;
    while (p.length > 4 && garde--) {
      let bi = -1, bc = 1e18, bp = null; const n = p.length;
      for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n], x = inter(a, b, c, d); if (!x) continue;
        if (croix(b, c, x) * croix(b, c, a) > 0) continue; const cout = aire([b, x, c]); if (cout < bc) { bc = cout; bi = i; bp = x; } }
      if (bi < 0) return null; const j = (bi + 1) % n; p[bi] = bp; p.splice(j, 1);
    }
    return p.length === 4 ? p : null;
  }
  function ranger(q) {   // sens horaire, en partant du coin en haut à gauche
    const cx = q.reduce((s, p) => s + p[0], 0) / 4, cy = q.reduce((s, p) => s + p[1], 0) / 4, r = q.slice().sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
    let k = 0; r.forEach((p, i) => { if (p[0] + p[1] < r[k][0] + r[k][1]) k = i; }); return r.slice(k).concat(r.slice(0, k));
  }
  /* Force du bord le long d'un côté : écart entre l'intérieur et l'extérieur, en comptant les points faibles plutôt que la moyenne. */
  function note(q, g, w, h) {
    let tot = 0, pire = 9e9;
    for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, v = [];
      for (let t = .05; t < .96; t += .03) { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; let m = 0; for (let e = -2; e <= 2; e++) { const xx = Math.round(x + nx * e), yy = Math.round(y + ny * e); if (xx >= 0 && yy >= 0 && xx < w && yy < h && g[yy * w + xx] > m) m = g[yy * w + xx]; } v.push(m); }
      v.sort((x, y) => x - y); const s = v[v.length * .3 | 0]; tot += s; if (s < pire) pire = s; }
    return (tot / 4 + pire) / 2;
  }
  /* Le papier est partout plus clair (ou partout plus foncé) que la table : sur un carrelage ou une ligne de texte, le signe change en route. */
  function constance(q, v, w, h) {
    let s = 0, n = 0; const cx = (q[0][0] + q[2][0]) / 2, cy = (q[0][1] + q[2][1]) / 2, lit = (x, y) => v[borne(Math.round(y), 0, h - 1) * w + borne(Math.round(x), 0, w - 1)];
    for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L; if ((cx - a[0]) * nx + (cy - a[1]) * ny < 0) { nx = -nx; ny = -ny; }
      for (let t = .06; t < .95; t += .03) { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, d = lit(x + nx * 4, y + ny * 4) - lit(x - nx * 4, y - ny * 4); s += borne(d / 6, -1, 1); n++; } }
    return Math.abs(s / n);
  }
  function convexe(q) { let s = 0; for (let i = 0; i < 4; i++) { const c = croix(q[i], q[(i + 1) % 4], q[(i + 2) % 4]); if (!c || (s && c * s < 0)) return false; s = c; } return true; }
  /* Recale chaque côté sur la crête du gradient, puis recoupe les quatre droites. */
  function affiner(q, g, w, h) {
    const dr = []; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L; let P = [];
      for (let t = .06; t < .95; t += 1.5 / L) { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; let m = 0, me = 0; for (let e = -4; e <= 4; e++) { const xx = Math.round(x + nx * e), yy = Math.round(y + ny * e); if (xx < 1 || yy < 1 || xx >= w - 1 || yy >= h - 1) continue; const v = g[yy * w + xx] * (1 - Math.abs(e) * .05); if (v > m) { m = v; me = e; } } if (m > 6) P.push([t * L, me, m]); }
      let A = 0, B = 0; for (let k = 0; k < 3 && P.length > 6; k++) { let s = 0, sx = 0, sy = 0, sxx = 0, sxy = 0; P.forEach(p => { s += p[2]; sx += p[2] * p[0]; sy += p[2] * p[1]; sxx += p[2] * p[0] * p[0]; sxy += p[2] * p[0] * p[1]; }); const de = s * sxx - sx * sx; if (!de) break; B = (s * sxy - sx * sy) / de; A = (sy - B * sx) / s; P = P.filter(p => Math.abs(p[1] - A - B * p[0]) < 1.6); }
      const f = u => [a[0] + (b[0] - a[0]) * u / L + nx * (A + B * u), a[1] + (b[1] - a[1]) * u / L + ny * (A + B * u)]; dr.push([f(0), f(L)]); }
    const r = [0, 1, 2, 3].map(i => inter(dr[(i + 3) % 4][0], dr[(i + 3) % 4][1], dr[i][0], dr[i][1])); if (r.some(p => !p)) return q;
    return r.every((p, i) => Math.hypot(p[0] - q[i][0], p[1] - q[i][1]) < Math.max(w, h) * .08) ? r : q;
  }
  /* Droites par transformée de Hough : sert quand le papier a presque la couleur de la table. */
  function droites(g, gx, gy, w, h, seuil) {
    const N = 120, R = Math.ceil(Math.hypot(w, h)), acc = new Float32Array(N * (2 * R + 1)), co = [], si = []; for (let i = 0; i < N; i++) { co.push(Math.cos(i * Math.PI / N)); si.push(Math.sin(i * Math.PI / N)); }
    for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { const p = y * w + x; if (g[p] < seuil) continue; const t = Math.atan2(gy[p], gx[p]) / Math.PI * N, c = Math.round(t); for (let e = -3; e <= 3; e++) { const i = ((c + e) % N + N) % N; acc[i * (2 * R + 1) + Math.round(x * co[i] + y * si[i]) + R] += Math.min(40, g[p]); } }
    const o = []; for (let k = 0; k < 10; k++) { let m = 0, mi = 0; for (let i = 0; i < acc.length; i++) if (acc[i] > m) { m = acc[i]; mi = i; } if (!m || (o.length && m < o[0].f * .12)) break; const i = mi / (2 * R + 1) | 0, r = mi % (2 * R + 1) - R; o.push({ a: i * Math.PI / N, r, f: m });
      for (let e = -6; e <= 6; e++) { let j = i + e, rr = r; if (j < 0) { j += N; rr = -r; } else if (j >= N) { j -= N; rr = -r; } for (let z = -9; z <= 9; z++) { const q = rr + z + R; if (q >= 0 && q <= 2 * R) acc[j * (2 * R + 1) + q] = 0; } } }
    return o.map(l => { const c = Math.cos(l.a), s = Math.sin(l.a); return { f: l.f, a: l.a, p: [c * l.r, s * l.r], q: [c * l.r - s * 100, s * l.r + c * 100] }; });
  }

  const entier = (im, m) => { const x = im.w * (m || 0), y = im.h * (m || 0); return [[x, y], [im.w - x, y], [im.w - x, im.h - y], [x, im.h - y]]; };
  /* Cherche les bords du document. Rend { cadre, sur, note } ; sur = false quand rien de net n'a été trouvé (cadre = presque toute la photo). */
  function detecter(im, taille) {
    const r = reduire(im, taille || 300), w = r.w, h = r.h, n = w * h, C = [0, 1, 2].map(c => { const v = new Float32Array(n); for (let i = 0; i < n; i++) v[i] = r.d[i * 3 + c]; return flouBoite(v, w, h, 1); });
    // gradient : le plus fort des trois canaux (un papier bleu clair sur une table beige n'a pas de bord en gris)
    const g = new Float32Array(n), gx = new Float32Array(n), gy = new Float32Array(n);
    C.forEach(v => { for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const p = y * w + x, a = (v[p + 1] - v[p - 1]) * 2 + v[p - w + 1] - v[p - w - 1] + v[p + w + 1] - v[p + w - 1], b = (v[p + w] - v[p - w]) * 2 + v[p + w - 1] - v[p - w - 1] + v[p + w + 1] - v[p - w + 1], m = Math.sqrt(a * a + b * b) / 4; if (m > g[p]) { g[p] = m; gx[p] = a; gy[p] = b; } } });
    const cand = [], ajoute = p => { if (p) { const q = quatreCotes(p); if (q) cand.push(ranger(q)); } };
    const lum = new Float32Array(n); for (let i = 0; i < n; i++) lum[i] = .299 * C[0][i] + .587 * C[1][i] + .114 * C[2][i]; const L2 = flouBoite(lum, w, h, 2), t = otsu(L2);
    [1, .9, 1.12].forEach(k => ajoute(zone(L2, w, h, t * k)));
    // écart à la couleur du pourtour : papier sombre, carte de couleur…
    const tri = [[], [], []]; for (let x = 0; x < w; x += 2) [x, (h - 1) * w + x].forEach(p => C.forEach((v, c) => tri[c].push(v[p]))); for (let y = 0; y < h; y += 2) [y * w, y * w + w - 1].forEach(p => C.forEach((v, c) => tri[c].push(v[p])));
    const med = tri.map(v => v.sort((a, b) => a - b)[v.length >> 1]), ec = new Float32Array(n); for (let i = 0; i < n; i++) ec[i] = Math.hypot(C[0][i] - med[0], C[1][i] - med[1], C[2][i] - med[2]); const E2 = flouBoite(ec, w, h, 2), te = otsu(E2); [1, .7].forEach(k => ajoute(zone(E2, w, h, te * k)));
    // quatre droites
    const s = Float32Array.from(g).sort(), l = droites(g, gx, gy, w, h, Math.max(5, s[n * .9 | 0])), ecart = (a, b) => { const d = Math.abs(a - b) % Math.PI; return Math.min(d, Math.PI - d); };
    for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) if (ecart(l[a].a, l[b].a) < .5) for (let c = 0; c < l.length; c++) for (let d = c + 1; d < l.length; d++) if (a < c && c !== b && d !== b && ecart(l[c].a, l[d].a) < .5 && ecart(l[a].a, l[c].a) > .9) {
      const q = [inter(l[a].p, l[a].q, l[c].p, l[c].q), inter(l[a].p, l[a].q, l[d].p, l[d].q), inter(l[b].p, l[b].q, l[d].p, l[d].q), inter(l[b].p, l[b].q, l[c].p, l[c].q)]; if (q.every(p => p && p[0] > -w * .04 && p[0] < w * 1.04 && p[1] > -h * .04 && p[1] < h * 1.04)) cand.push(ranger(q)); }
    let best = null, bs = 0;
    cand.forEach(q0 => { if (!convexe(q0)) return; const q = affiner(q0, g, w, h); if (!convexe(q)) return; const A = aire(q) / n; if (A < .07 || A > .985) return;
      const c = [0, 1, 2, 3].map(i => Math.hypot(q[i][0] - q[(i + 1) % 4][0], q[i][1] - q[(i + 1) % 4][1])); if (Math.min.apply(0, c) < Math.max(w, h) * .12 || Math.max(c[0] / c[2], c[2] / c[0], c[1] / c[3], c[3] / c[1]) > 2.4) return;
      const s2 = note(q, g, w, h) * Math.pow(A, .55) * (.25 + constance(q, L2, w, h)); if (s2 > bs) { bs = s2; best = q; } });
    const sur = !!best && note(best, g, w, h) > 5; if (!sur) return { cadre: entier(im, .04), sur: false, note: bs };
    const kx = im.w / w, ky = im.h / h; return { cadre: best.map(p => [borne(p[0] * kx, 0, im.w), borne(p[1] * ky, 0, im.h)]), sur: true, note: bs };
  }

  /* Proportions réelles d'une feuille vue de biais (Zhang et He, 2003) : sans cela, une page prise penchée sort écrasée. */
  function proportions(q, W, H) {
    const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), simple = (d(q[0], q[1]) + d(q[3], q[2])) / (d(q[0], q[3]) + d(q[1], q[2])), u0 = W / 2, v0 = H / 2, f = p => [p[0] - u0, p[1] - v0, 1], m1 = f(q[0]), m2 = f(q[1]), m3 = f(q[3]), m4 = f(q[2]);
    const x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], s = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], k2 = s(x(m1, m4), m3) / s(x(m2, m4), m3), k3 = s(x(m1, m4), m2) / s(x(m3, m4), m2);
    const n2 = [k2 * m2[0] - m1[0], k2 * m2[1] - m1[1], k2 - 1], n3 = [k3 * m3[0] - m1[0], k3 * m3[1] - m1[1], k3 - 1]; if (Math.abs(n2[2]) < .02 || Math.abs(n3[2]) < .02) return simple;
    const f2 = -(n2[0] * n3[0] + n2[1] * n3[1]) / (n2[2] * n3[2]), D = Math.max(W, H); if (!(f2 > D * D * .3 && f2 < D * D * 9)) return simple;
    const r = Math.sqrt(((n2[0] * n2[0] + n2[1] * n2[1]) / f2 + n2[2] * n2[2]) / ((n3[0] * n3[0] + n3[1] * n3[1]) / f2 + n3[2] * n3[2])); return r > simple * .6 && r < simple * 1.7 ? r : simple;
  }
  /* Une feuille A4 à peu de chose près devient exactement une A4. */
  const arrondiA4 = r => { const a = Math.SQRT2; return Math.abs(r * a - 1) < .075 ? 1 / a : Math.abs(r / a - 1) < .075 ? a : r; };

  /* Redresse le cadre en rectangle. o : { max, ratio } */
  function redresser(im, q, o) {
    const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), l = Math.max(d(q[0], q[1]), d(q[3], q[2])), ht = Math.max(d(q[0], q[3]), d(q[1], q[2])), r = o.ratio || l / ht;
    let H = Math.max(ht, l / r), W = H * r; const k = Math.min(1, o.max / Math.max(W, H)); W = Math.max(8, Math.round(W * k)); H = Math.max(8, Math.round(H * k));
    const x0 = q[0][0], y0 = q[0][1], x1 = q[1][0], y1 = q[1][1], x2 = q[2][0], y2 = q[2][1], x3 = q[3][0], y3 = q[3][1], a1 = x1 - x2, a2 = x3 - x2, a3 = x0 - x1 + x2 - x3, b1 = y1 - y2, b2 = y3 - y2, b3 = y0 - y1 + y2 - y3, den = a1 * b2 - a2 * b1;
    const g = (a3 * b2 - a2 * b3) / den, h = (a1 * b3 - a3 * b1) / den, A = x1 - x0 + g * x1, B = x3 - x0 + h * x3, D = y1 - y0 + g * y1, E = y3 - y0 + h * y3, S = im.d, sw = im.w, mx = sw - 1.001, my = im.h - 1.001, out = Image2(W, H), O = out.d;
    for (let y = 0, p = 0; y < H; y++) { const v = (y + .5) / H; for (let x = 0; x < W; x++, p += 4) { const u = (x + .5) / W, z = 1 / (g * u + h * v + 1); let sx = (A * u + B * v + x0) * z - .5, sy = (D * u + E * v + y0) * z - .5; sx = sx < 0 ? 0 : sx > mx ? mx : sx; sy = sy < 0 ? 0 : sy > my ? my : sy;
      const ix = sx | 0, iy = sy | 0, fx = sx - ix, fy = sy - iy, i = (iy * sw + ix) * 4, j = i + sw * 4, w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
      O[p] = S[i] * w00 + S[i + 4] * w10 + S[j] * w01 + S[j + 4] * w11; O[p + 1] = S[i + 1] * w00 + S[i + 5] * w10 + S[j + 1] * w01 + S[j + 5] * w11; O[p + 2] = S[i + 2] * w00 + S[i + 6] * w10 + S[j + 2] * w01 + S[j + 6] * w11; O[p + 3] = 255; } }
    return out;
  }

  /* Papier vu sans l'encre : le plus clair de chaque voisinage, lissé. Diviser l'image par ce fond retire ombres et jaunissement. */
  function papier(im) {
    const r = reduire(im, 160), w = r.w, h = r.h, n = w * h, rayon = Math.max(3, Math.round(Math.max(w, h) / 22)), f = [];
    for (let c = 0; c < 3; c++) { let v = new Float32Array(n); for (let i = 0; i < n; i++) v[i] = r.d[i * 3 + c]; const t = new Float32Array(n), u = new Float32Array(n);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let e = Math.max(0, x - rayon); e <= Math.min(w - 1, x + rayon); e++) if (v[y * w + e] > m) m = v[y * w + e]; t[y * w + x] = m; }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let e = Math.max(0, y - rayon); e <= Math.min(h - 1, y + rayon); e++) if (t[e * w + x] > m) m = t[e * w + x]; u[y * w + x] = m; }
      f.push(flouBoite(flouBoite(u, w, h, rayon), w, h, rayon >> 1)); }
    return { w, h, f };
  }
  Numerisation.FILTRES = [['original', 'Original'], ['magique', 'Couleur nette'], ['eclairci', 'Éclairci'], ['gris', 'Gris'], ['nb', 'Noir et blanc']];
  /* o : { filtre, lum (-100 à 100), con (-100 à 100) } */
  function filtrer(im, o) {
    const W = im.w, H = im.h, n = W * H, S = im.d, out = Image2(W, H), O = out.d, F = o.filtre || 'original', lum = (o.lum || 0) * 1.1, co = 1 + (o.con || 0) / 100 * (o.con > 0 ? 1.6 : .8);
    const T = new Uint8ClampedArray(512); const courbe = (noir, blanc) => { for (let i = 0; i < 512; i++) T[i] = ((i - noir) * 255 / (blanc - noir) - 128) * co + 128 + lum; };
    if (F === 'original') { courbe(0, 255); for (let i = 0; i < n * 4; i += 4) { O[i] = T[S[i]]; O[i + 1] = T[S[i + 1]]; O[i + 2] = T[S[i + 2]]; O[i + 3] = 255; } return out; }
    const P = papier(im), doux = F === 'eclairci' ? .55 : 1, G = F === 'nb' ? new Uint8ClampedArray(n) : null; if (F === 'nb') courbe(0, 255); else courbe(F === 'magique' ? 38 : F === 'gris' ? 22 : 8, F === 'eclairci' ? 250 : 240);
    const kx = P.w / W, ky = P.h / H;
    for (let y = 0, p = 0, q = 0; y < H; y++) { const fy = borne((y + .5) * ky - .5, 0, P.h - 1.001), iy = fy | 0, ty = fy - iy; for (let x = 0; x < W; x++, p += 4, q++) { const fx = borne((x + .5) * kx - .5, 0, P.w - 1.001), ix = fx | 0, tx = fx - ix, i = iy * P.w + ix, a = (1 - tx) * (1 - ty), b = tx * (1 - ty), c = (1 - tx) * ty, d = tx * ty; let r = 0, v = 0, l = 0;
      for (let z = 0; z < 3; z++) { const f = P.f[z], m = f[i] * a + f[i + 1] * b + f[i + P.w] * c + f[i + P.w + 1] * d, g = 255 / Math.max(40, m), e = Math.min(511, S[p + z] * (1 + (g - 1) * doux)) | 0; if (z === 0) r = e; else if (z === 1) v = e; else l = e; }
      if (F === 'gris' || F === 'nb') { const e = (r * 77 + v * 150 + l * 29) >> 8; if (G) G[q] = e > 255 ? 255 : e; else O[p] = O[p + 1] = O[p + 2] = T[e]; } else { O[p] = T[r]; O[p + 1] = T[v]; O[p + 2] = T[l]; } O[p + 3] = 255; } }
    if (!G) return out;
    // noir et blanc : seuil local (Bradley et Roth), bords adoucis pour que les lettres restent lisibles en petit
    const I = new Float64Array((W + 1) * (H + 1)); for (let y = 0; y < H; y++) { let r = 0; for (let x = 0; x < W; x++) { r += G[y * W + x]; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + r; } }
    const s = Math.max(6, Math.round(Math.max(W, H) / 40)), t = .16 - (o.lum || 0) / 700 - 0, raide = 9 + (o.con || 0) / 14;
    for (let y = 0, p = 0, q = 0; y < H; y++) { const y1 = Math.max(0, y - s), y2 = Math.min(H, y + s + 1); for (let x = 0; x < W; x++, p += 4, q++) { const x1 = Math.max(0, x - s), x2 = Math.min(W, x + s + 1), m = (I[y2 * (W + 1) + x2] - I[y1 * (W + 1) + x2] - I[y2 * (W + 1) + x1] + I[y1 * (W + 1) + x1]) / ((x2 - x1) * (y2 - y1)); O[p] = O[p + 1] = O[p + 2] = 128 + (G[q] - m * (1 - t)) * raide; O[p + 3] = 255; } }
    return out;
  }
  /* Photo à refaire ? Rend { sombre, floue, lumiere, nettete }. */
  function qualite(im) {
    const r = reduire(im, 600), w = r.w, h = r.h, l = new Float32Array(w * h); let s = 0; for (let i = 0; i < w * h; i++) { l[i] = .299 * r.d[i * 3] + .587 * r.d[i * 3 + 1] + .114 * r.d[i * 3 + 2]; s += l[i]; } const v = [];
    for (let by = 0; by < 8; by++) for (let bx = 0; bx < 8; bx++) { let a = 0, b = 0, n = 0; for (let y = 1 + by * (h >> 3); y < Math.min(h - 1, (by + 1) * (h >> 3)); y++) for (let x = 1 + bx * (w >> 3); x < Math.min(w - 1, (bx + 1) * (w >> 3)); x++) { const p = y * w + x, e = 4 * l[p] - l[p - 1] - l[p + 1] - l[p - w] - l[p + w]; a += e; b += e * e; n++; } if (n) v.push(b / n - a * a / n / n); }
    v.sort((a, b) => b - a); const net = Math.sqrt(v[Math.min(5, v.length - 1)] || 0), lu = s / w / h; return { lumiere: lu, nettete: net, sombre: lu < 60, floue: net < 7 };
  }
  Object.assign(Numerisation, { detecter, redresser, filtrer, qualite, proportions, arrondiA4, entier });
