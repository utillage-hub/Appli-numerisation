  /* PDF : une image JPEG par page, écrite telle quelle. pages : [{ jpeg: Uint8Array, w, h, gris }], o : { format: 'a4' | 'image', marge (mm), titre } */
  Numerisation.pdf = function (pages, o) {
    o = o || {}; const PT = 72 / 25.4, bouts = [], pos = []; let n = 0; const oct = s => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u; }, met = x => { const u = typeof x === 'string' ? oct(x) : x; bouts.push(u); n += u.length; }, f = v => +v.toFixed(2);
    const hexa = s => '<FEFF' + Array.from({ length: s.length }, (_, i) => ('000' + s.charCodeAt(i).toString(16)).slice(-4)).join('') + '>', objet = (k, c) => { pos[k] = n; met(k + ' 0 obj\n'); c.forEach(met); met('\nendobj\n'); };
    met('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'); objet(1, ['<</Type/Catalog/Pages 2 0 R>>']); objet(2, ['<</Type/Pages/Count ' + pages.length + '/Kids[' + pages.map((_, i) => (4 + i * 3) + ' 0 R').join(' ') + ']>>']); objet(3, ['<</Producer(Appli-numerisation)' + (o.titre ? '/Title' + hexa(o.titre) : '') + '>>']);
    pages.forEach((p, i) => { const k = 4 + i * 3, couche = p.w > p.h, m = (o.marge || 0) * PT; let W, H, w, h;
      if (o.format === 'image') { w = p.w / 200 * 72; h = p.h / 200 * 72; W = w + 2 * m; H = h + 2 * m; } else { W = (couche ? 297 : 210) * PT; H = (couche ? 210 : 297) * PT; const z = Math.min((W - 2 * m) / p.w, (H - 2 * m) / p.h); w = p.w * z; h = p.h * z; }
      const c = 'q ' + f(w) + ' 0 0 ' + f(h) + ' ' + f((W - w) / 2) + ' ' + f((H - h) / 2) + ' cm /I Do Q';
      objet(k, ['<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + f(W) + ' ' + f(H) + ']/Resources<</XObject<</I ' + (k + 2) + ' 0 R>>>>/Contents ' + (k + 1) + ' 0 R>>']); objet(k + 1, ['<</Length ' + c.length + '>>\nstream\n' + c + '\nendstream']);
      objet(k + 2, ['<</Type/XObject/Subtype/Image/Width ' + p.w + '/Height ' + p.h + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + p.jpeg.length + '>>\nstream\n', p.jpeg, '\nendstream']); });
    const x = n, t = 4 + pages.length * 3; met('xref\n0 ' + t + '\n0000000000 65535 f \n' + pos.slice(1).map(q => ('000000000' + q).slice(-10) + ' 00000 n \n').join('') + 'trailer\n<</Size ' + t + '/Root 1 0 R/Info 3 0 R>>\nstartxref\n' + x + '\n%%EOF');
    const r = new Uint8Array(n); let a = 0; bouts.forEach(u => { r.set(u, a); a += u.length; }); return r;
  };
