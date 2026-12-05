/* Prosedürel araç çizimi (yandan görünüş) ve ekspertiz parça şeması (üstten).
   Telifsiz, özgün; hiçbir gerçek modeli taklit etmez. Oyun ve önizleme aynı dosyayı ES modülü olarak kullanır. */
  const BODIES = {
    sedan:   { x0: 22, x1: 298, bump: 92, deck: 70, trunk: 74,  belt: 66, c: 108, roof: 38, a: 172, aB: 206, hood: 290, hoodY: 72, rw: 78, fw: 242, r: 18, sill: 104, label: 'Sedan' },
    hatch:   { x0: 40, x1: 290, bump: 92, deck: 60, trunk: 46,  belt: 64, c: 74,  roof: 36, a: 170, aB: 200, hood: 284, hoodY: 72, rw: 84, fw: 236, r: 18, sill: 104, label: 'Hatchback' },
    suv:     { x0: 24, x1: 298, bump: 90, deck: 48, trunk: 28,  belt: 58, c: 38,  roof: 24, a: 190, aB: 214, hood: 292, hoodY: 60, rw: 78, fw: 242, r: 21, sill: 100, label: 'SUV' },
    pickup:  { x0: 20, x1: 298, bump: 92, deck: 62, trunk: 120, belt: 62, c: 126, roof: 30, a: 190, aB: 210, hood: 294, hoodY: 62, rw: 72, fw: 246, r: 20, sill: 102, label: 'Pikap' },
    sport:   { x0: 26, x1: 300, bump: 96, deck: 78, trunk: 84,  belt: 76, c: 122, roof: 52, a: 166, aB: 216, hood: 296, hoodY: 86, rw: 80, fw: 240, r: 17, sill: 106, label: 'Spor' },
    classic: { x0: 24, x1: 296, bump: 90, deck: 66, trunk: 74,  belt: 64, c: 98,  roof: 36, a: 178, aB: 198, hood: 292, hoodY: 66, rw: 76, fw: 240, r: 17, sill: 102, label: 'Klasik', boxy: true }
  };
  const COLORS = [
    ['Beyaz', '#f4f4f2'], ['Gümüş', '#b9bec6'], ['Siyah', '#24262b'], ['Kırmızı', '#c4302b'], ['Lacivert', '#23396b'],
    ['Füme', '#5b6068'], ['Bej', '#c9b38f'], ['Yeşil', '#2f6b4f'], ['Sarı', '#f2c230'], ['Turuncu', '#e0702a']
  ];
  const rng = (s) => () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6D2B79F5 | 0, s = s + Math.imul(s ^ (s >>> 7), 61 | s) ^ s, ((s ^ (s >>> 14)) >>> 0) / 4294967296));
  const shade = (hex, k) => { // k<0 koyulaştır, k>0 aç
    const n = parseInt(hex.slice(1), 16), f = (c) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
    return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((c) => f(c).toString(16).padStart(2, '0')).join('');
  };
  // Köşeleri yumuşatılmış yol: her köşede Q, kenar ortalarından geçer
  const smooth = (pts, t) => {
    const m = (p, q, f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
    let d = '';
    pts.forEach((p, i) => {
      const prev = pts[(i - 1 + pts.length) % pts.length], next = pts[(i + 1) % pts.length];
      const a = m(p, prev, t), b = m(p, next, t);
      d += (i ? 'L' : 'M') + a.map((v) => v.toFixed(1)) + 'Q' + p + ' ' + b.map((v) => v.toFixed(1));
    });
    return d + 'Z';
  };
  // Açık yol: uçlar keskin, aradaki köşeler yumuşak (gövde üst profili için)
  const openPath = (pts, t) => {
    const m = (p, q, f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f].map((v) => v.toFixed(1));
    let d = 'M' + pts[0];
    for (let i = 1; i < pts.length - 1; i++) d += 'L' + m(pts[i], pts[i - 1], t) + 'Q' + pts[i] + ' ' + m(pts[i], pts[i + 1], t);
    return d + 'L' + pts[pts.length - 1];
  };

  /* Dönem dili: gövde yumuşaklığı, cam/kuşak oranı, jant boyu, far ve tampon. Hiçbiri gerçek bir modelden alınmadı. */
  const ERAS = {
    klasik: { label: '1975–1995', t: 0.14, belt: 3, roof: 0, dr: -2 },
    y2k:    { label: '1996–2012', t: 0.42, belt: 0, roof: 0, dr: 0 },
    modern: { label: '2013 ve sonrası', t: 0.30, belt: -3, roof: 1, dr: 2 }
  };
  const eraOf = (year) => (year < 1996 ? 'klasik' : year < 2013 ? 'y2k' : 'modern');
  const pol = (cx, cy, rad, deg) => [cx + Math.cos(deg * Math.PI / 180) * rad, cy + Math.sin(deg * Math.PI / 180) * rad].map((v) => v.toFixed(2)).join(',');
  const wedge = (cx, cy, rin, rout, a, win, wout) =>
    `M${pol(cx, cy, rin, a - win)}L${pol(cx, cy, rout, a - wout)}A${rout.toFixed(2)},${rout.toFixed(2)} 0 0 1 ${pol(cx, cy, rout, a + wout)}L${pol(cx, cy, rin, a + win)}A${rin.toFixed(2)},${rin.toFixed(2)} 0 0 0 ${pol(cx, cy, rin, a - win)}Z`;
  const disc = (x, y, rr) => `M${(x - rr).toFixed(2)},${y}a${rr.toFixed(2)},${rr.toFixed(2)} 0 1,0 ${(2 * rr).toFixed(2)},0a${rr.toFixed(2)},${rr.toFixed(2)} 0 1,0 ${(-2 * rr).toFixed(2)},0Z`;

  // Tekerlek: lastik, fren diski ve kaliper, delikli jant yüzü (evenodd), göbek
  function wheel(x, y, R, style, dark, caliper, id) {
    const rr = R * (style === 'hubcap' ? 0.64 : 0.7);
    let s = `<circle cx="${x}" cy="${y}" r="${R}" fill="url(#${id}t)"/><circle cx="${x}" cy="${y}" r="${(R - 1.3).toFixed(1)}" fill="none" stroke="#3b3e44" stroke-width=".8"/>` +
      `<circle cx="${x}" cy="${y}" r="${(rr * 0.95).toFixed(1)}" fill="#1f2125"/>`;
    let holes = '';
    if (style === 'hubcap') {
      for (let i = 0; i < 8; i++) holes += wedge(x, y, rr * 0.7, rr * 0.84, i * 45 + 22, 9, 8);
      return s + `<path d="${disc(x, y, rr)}${holes}" fill="url(#${id}c)" fill-rule="evenodd"/>` +
        `<circle cx="${x}" cy="${y}" r="${(rr * 0.55).toFixed(1)}" fill="none" stroke="#8e949c" stroke-width=".9"/>` +
        `<circle cx="${x}" cy="${y}" r="${(rr * 0.24).toFixed(1)}" fill="url(#${id}c)" stroke="#7d838b" stroke-width=".6"/>`;
    }
    s += `<circle cx="${x}" cy="${y}" r="${(rr * 0.66).toFixed(1)}" fill="#71757c"/><circle cx="${x}" cy="${y}" r="${(rr * 0.4).toFixed(1)}" fill="#4d5157"/>` +
      `<path d="${wedge(x, y, rr * 0.46, rr * 0.78, -48, 20, 20)}" fill="${caliper}"/>`;
    if (style === 'five') for (let i = 0; i < 5; i++) holes += wedge(x, y, rr * 0.32, rr * 0.86, i * 72 - 54, 15, 23);
    if (style === 'multi') for (let i = 0; i < 10; i++) holes += wedge(x, y, rr * 0.34, rr * 0.87, i * 36, 6.5, 10);
    if (style === 'y') for (let i = 0; i < 5; i++) holes += wedge(x, y, rr * 0.34, rr * 0.87, i * 72 + 36, 13, 19) + wedge(x, y, rr * 0.58, rr * 0.87, i * 72, 3.5, 6);
    if (style === 'mesh') for (let i = 0; i < 14; i++) holes += wedge(x, y, rr * 0.52, rr * 0.87, i * 25.7, 5, 7) + wedge(x, y, rr * 0.3, rr * 0.47, i * 25.7 + 12.85, 6, 7);
    return s + `<path d="${disc(x, y, rr)}${holes}" fill="url(#${id}${dark ? 'd' : 'r'})" fill-rule="evenodd"/>` +
      `<circle cx="${x}" cy="${y}" r="${rr.toFixed(1)}" fill="none" stroke="#fff" stroke-opacity="${dark ? 0.25 : 0.6}" stroke-width=".8"/>` +
      `<circle cx="${x}" cy="${y}" r="${(rr * 0.2).toFixed(1)}" fill="url(#${id}${dark ? 'd' : 'r'})" stroke="#000" stroke-opacity=".3" stroke-width=".6"/>` +
      `<circle cx="${x}" cy="${y}" r="${(rr * 0.08).toFixed(1)}" fill="#202226"/>`;
  }

  let uid = 0;
  function carSVG(o = {}) {
    const era = ERAS[o.era] ? o.era : o.body === 'classic' ? 'klasik' : 'modern', e = ERAS[era];
    const b0 = BODIES[o.body] || BODIES.sedan, col = o.color || '#c4302b', r = rng(o.seed || 7), id = 'c' + (++uid);
    const tall = o.body === 'suv' || o.body === 'pickup';
    const b = { ...b0, belt: b0.belt + e.belt, roof: b0.roof + e.roof, r: b0.r + e.dr + (tall ? 1 : 0) };
    const t = b0.boxy ? Math.min(e.t, 0.18) : e.t;
    // Gövde: üst profil yumuşatılmış, alt kenarda iki çamurluk kemeri
    const top = [[b.x0, b.bump], [b.x0 + 2, b.deck], [b.trunk, b.belt - 2], [b.c, b.roof], [b.a, b.roof], [b.aB, b.belt], [b.hood, b.hoodY], [b.x1, b.bump]];
    if (o.body === 'pickup') top.splice(2, 1, [b.trunk - 6, b.deck], [b.trunk, b.deck]);
    const arch = (x) => `L${x + b.r + 5},${b.sill}A${b.r + 5},${b.r + 5} 0 0 0 ${x - b.r - 5},${b.sill}`;
    const upper = openPath(top, t);
    const bodyPath = upper + `L${b.x1 - 2},${b.sill}` + arch(b.fw) + arch(b.rw) + `L${b.x0 + 2},${b.sill}Z`;
    const glass = smooth([[b.trunk + 8, b.belt - 3], [b.c + 4, b.roof + 6], [b.a - 2, b.roof + 6], [b.aB - 7, b.belt - 3]], era === 'klasik' ? 0.16 : 0.3);
    const H = b.sill - b.belt, mid = b.belt + H * 0.5, bx = Math.round((b.c + b.a) / 2) + 6;
    const doors = o.body === 'sport' || o.body === 'pickup' ? 1 : 2;
    const edge = doors === 1 ? b.c + 14 : Math.max(b.c + 10, b.rw + b.r + 8);
    const dk = shade(col, -0.45), lt = shade(col, 0.55);
    // Seede bağlı ayrıntı: jant deseni, koyu jant, kaliper rengi
    const style = era === 'klasik' ? (r() < 0.8 ? 'hubcap' : 'five') : (era === 'y2k' ? ['five', 'y', 'multi'] : ['multi', 'y', 'mesh', 'five'])[Math.floor(r() * (era === 'y2k' ? 3 : 4))];
    const dark = r() < (o.body === 'sport' ? 0.7 : era === 'modern' ? 0.35 : 0.1);
    const caliper = (o.body === 'sport' && r() < 0.7) || (era === 'modern' && r() < 0.2) ? '#c8302b' : '#5b6068';

    const pillar = era === 'modern' ? ['#14171b', 4] : era === 'y2k' ? ['#1c1f24', 3] : [shade(col, -0.12), 3.5];
    let pillars = `<path d="M${bx},${b.roof + 3}V${b.belt}" stroke="${pillar[0]}" stroke-width="${pillar[1]}"/>`;
    if (doors === 2 && edge - b.c > 30) pillars += `<path d="M${edge - 3},${b.roof + 3}V${b.belt}" stroke="${pillar[0]}" stroke-width="${pillar[1] + 1}"/>`;
    const trim = era === 'klasik' ? `<path d="${glass}" fill="none" stroke="url(#${id}c)" stroke-width="1.8"/>` : era === 'y2k' && r() < 0.5 ? `<path d="${glass}" fill="none" stroke="#c9ced5" stroke-width="1"/>` : '';

    // Kapı aralıkları ve kollar
    const seam = (x1, x2) => `<path d="M${x1},${b.belt + 1}Q${x1 + (x2 - x1) * 0.2 - 3},${mid} ${x2},${b.sill - 3}" fill="none" stroke="${dk}" stroke-opacity=".75" stroke-width="1"/>`;
    let seams = seam(b.aB + 2, b.aB - 1) + seam(edge, doors === 2 ? b.rw + b.r + 6 : edge - 3);
    if (doors === 2) seams += `<path d="M${bx},${b.belt + 1}V${b.sill - 3}" stroke="${dk}" stroke-opacity=".75" stroke-width="1"/>`;
    const handle = (x) => era === 'klasik' ? `<rect x="${x}" y="${b.belt + 6}" width="9" height="2.6" rx="1.3" fill="url(#${id}c)"/>`
      : era === 'y2k' ? `<rect x="${x}" y="${b.belt + 6}" width="10" height="3" rx="1.5" fill="${col}" stroke="${dk}" stroke-width=".8"/>`
      : `<rect x="${x}" y="${b.belt + 6.5}" width="10" height="1.6" rx=".8" fill="${dk}"/>`;
    const handles = handle(bx + 6) + (doors === 2 ? handle(edge + 5) : '');

    // Farlar ve stoplar (gövde içinde kırpılır)
    const fx = b.x1, ry = b.deck;
    const lights = era === 'klasik'
      ? `<rect x="${fx - 11}" y="${b.hoodY + 3}" width="10" height="9" rx="2" fill="url(#${id}c)"/><rect x="${fx - 9.5}" y="${b.hoodY + 4.5}" width="7" height="6" rx="3" fill="#fff6d0"/><rect x="${fx - 11}" y="${b.hoodY + 13}" width="10" height="3" rx="1" fill="#f0a030"/>` +
        `<rect x="${b.x0}" y="${ry + 4}" width="7" height="12" rx="1.5" fill="#c8302b"/><rect x="${b.x0}" y="${ry + 4}" width="7" height="4" rx="1" fill="#f0a030"/>`
      : era === 'y2k'
        ? `<path d="M${fx - 24},${b.hoodY + 3}Q${fx - 8},${b.hoodY + 0.5} ${fx},${b.hoodY + 5}L${fx},${b.hoodY + 11}Q${fx - 14},${b.hoodY + 11} ${fx - 24},${b.hoodY + 3}Z" fill="url(#${id}h)" stroke="#9aa1aa" stroke-width=".6"/>` +
          `<rect x="${b.x0}" y="${ry + 3}" width="10" height="11" rx="3.5" fill="url(#${id}l)"/>`
        : `<path d="M${fx - 28},${b.hoodY + 3}L${fx},${b.hoodY + 4.5}L${fx},${b.hoodY + 8}L${fx - 26},${b.hoodY + 6}Z" fill="#1c232b"/><path d="M${fx - 26},${b.hoodY + 3.6}L${fx},${b.hoodY + 5}" stroke="#eaf7ff" stroke-width="1.6"/><path d="M${fx - 26},${b.hoodY + 3.6}L${fx},${b.hoodY + 5}" stroke="#9fdcff" stroke-opacity=".35" stroke-width="4.5"/>` +
          `<rect x="${b.x0}" y="${ry + 3}" width="18" height="3.4" rx="1.2" fill="#e0372f"/><rect x="${b.x0}" y="${ry + 1.5}" width="18" height="6.5" rx="3" fill="#ff3b30" opacity=".22"/>`;

    // Tampon ve alt kaplama
    const low = tall || era !== 'klasik';
    let trimLow = low ? `<rect x="${b.x1 - 24}" y="${b.bump + 3}" width="26" height="${b.sill - b.bump}" fill="#24272c"/><rect x="${b.x0 - 2}" y="${b.bump + 4}" width="22" height="${b.sill - b.bump}" fill="#24272c"/>` : '';
    if (era === 'modern' || tall) trimLow += `<rect x="${b.rw + b.r + 5}" y="${b.sill - (tall ? 8 : 5)}" width="${b.fw - b.rw - 2 * b.r - 10}" height="10" fill="${tall ? '#22252a' : dk}" opacity="${tall ? 1 : 0.55}"/>`;
    if (era === 'y2k' && !tall) trimLow += `<rect x="${b.rw + b.r + 7}" y="${mid + 2}" width="${b.fw - b.rw - 2 * b.r - 14}" height="2.6" rx="1.3" fill="#2a2d32"/>`;
    if (era === 'klasik') trimLow += `<path d="M${b.x0 + 12},${mid - 2}H${b.x1 - 12}" stroke="url(#${id}c)" stroke-width="1.4"/>`;
    const chrome = era === 'klasik' ? `<rect x="${b.x1 - 22}" y="${b.bump - 3}" width="25" height="5" rx="2.5" fill="url(#${id}c)"/><rect x="${b.x0 - 3}" y="${b.bump - 3}" width="25" height="5" rx="2.5" fill="url(#${id}c)"/>` : '';
    const flares = tall ? [b.rw, b.fw].map((x) => `<path d="M${x - b.r - 5},${b.sill}A${b.r + 5},${b.r + 5} 0 0 1 ${x + b.r + 5},${b.sill}" fill="none" stroke="#202328" stroke-width="5"/>`).join('') : '';
    const crease = era === 'klasik' ? '' : `<path d="M${b.x0 + 12},${b.belt + H * 0.3 + 3}L${b.x1 - 16},${b.belt + H * 0.3 - 3}" stroke="${lt}" stroke-opacity="${era === 'modern' ? 0.75 : 0.35}" stroke-width="1"/><path d="M${b.x0 + 12},${b.belt + H * 0.3 + 4.4}L${b.x1 - 16},${b.belt + H * 0.3 - 1.6}" stroke="${dk}" stroke-opacity=".3" stroke-width="1"/>`;
    const mirror = `<path d="M${b.aB - 7},${b.belt - 1}q-1,-5 5,-6h3q2.5,0 2.5,2.5v1.5q0,2 -2.5,2Z" fill="${era === 'modern' && r() < 0.4 ? '#16191d' : col}" stroke="${dk}" stroke-width=".6"/>`;
    let extras = '';
    if (o.body === 'suv') extras += `<path d="M${b.c + 6},${b.roof - 2}H${b.a - 10}" stroke="#1d2024" stroke-width="2.4" stroke-linecap="round"/><path d="M${b.c + 10},${b.roof - 1}v2.5M${b.a - 14},${b.roof - 1}v2.5" stroke="#1d2024" stroke-width="2"/>`;
    if (o.body === 'sport') extras += `<path d="M${b.x0 + 2},${b.deck}l-2,-4h16l2,4Z" fill="${dk}"/>`;
    if (o.body === 'pickup') extras += `<path d="M${b.trunk - 4},${b.deck + 2}V${b.sill - 5}M${b.x0 + 6},${b.deck + 2}V${b.bump}" stroke="${dk}" stroke-opacity=".7" stroke-width="1"/><path d="M${b.x0 + 3},${b.deck + 1}H${b.trunk - 7}" stroke="#1d2024" stroke-width="2"/>`;
    if (era === 'klasik') extras += `<path d="M${b.fw + b.r + 3},${b.hoodY + 1}L${b.fw + b.r - 3},${b.hoodY - 26}" stroke="#2b2d31" stroke-width=".8"/>`;

    let dirt = '';
    for (let i = 0; i < (o.dirt || 0) * 40; i++) dirt += `<circle cx="${(b.x0 + r() * (b.x1 - b.x0)).toFixed(1)}" cy="${(b.belt + r() * H).toFixed(1)}" r="${(0.8 + r() * 2).toFixed(1)}" fill="#6b5033" opacity=".45"/>`;
    if (o.damage) {
      const dx = b.rw + r() * (b.fw - b.rw - 30);
      dirt += `<ellipse cx="${dx.toFixed(1)}" cy="${b.belt + 18}" rx="16" ry="7" fill="${shade(col, -0.35)}" opacity=".55"/>` +
        `<path d="M${dx - 22},${b.belt + 10}l14,5m-6,-9l18,8m-10,8l22,-4" stroke="#fff" stroke-opacity=".6" stroke-width="1.2" fill="none"/>`;
    }
    const sign = o.price ? `<g transform="translate(${b.c + 10},${b.roof + 10}) rotate(-3)"><rect width="46" height="22" rx="2" fill="#ffc928"/><text x="23" y="9" font-size="6.5" font-weight="800" text-anchor="middle" fill="#17191c" font-family="Manrope,sans-serif" letter-spacing=".8">SATILIK</text><text x="23" y="19" font-size="9" text-anchor="middle" fill="#17191c" font-family="Anton,Impact,sans-serif">${o.price}</text></g>` : '';
    const g = b.sill + b.r;
    return `<svg viewBox="0 0 320 130" role="img" aria-label="${o.label || b.label}" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="${id}p" gradientUnits="userSpaceOnUse" x1="0" y1="${b.roof}" x2="0" y2="${b.sill + 4}"><stop offset="0" stop-color="${shade(col, 0.32)}"/><stop offset=".38" stop-color="${col}"/><stop offset=".66" stop-color="${shade(col, -0.1)}"/><stop offset="1" stop-color="${shade(col, -0.42)}"/></linearGradient>
<linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".22" stop-color="#fff" stop-opacity=".3"/><stop offset=".46" stop-color="#fff" stop-opacity=".04"/><stop offset=".72" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="${id}u" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient>
<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d7287"/><stop offset=".55" stop-color="#26313d"/><stop offset="1" stop-color="#11161c"/></linearGradient>
<linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7f9fb"/><stop offset=".45" stop-color="#a3a9b1"/><stop offset=".6" stop-color="#e9ecef"/><stop offset="1" stop-color="#6b7179"/></linearGradient>
<linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f3f6"/><stop offset=".5" stop-color="#a9afb7"/><stop offset="1" stop-color="#dfe2e6"/></linearGradient>
<linearGradient id="${id}d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#60656c"/><stop offset=".5" stop-color="#2b2e33"/><stop offset="1" stop-color="#43474d"/></linearGradient>
<linearGradient id="${id}h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffdf2"/><stop offset="1" stop-color="#c9ced5"/></linearGradient>
<linearGradient id="${id}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6a5f"/><stop offset="1" stop-color="#a51f19"/></linearGradient>
<radialGradient id="${id}t"><stop offset=".55" stop-color="#2d3035"/><stop offset="1" stop-color="#101113"/></radialGradient>
<radialGradient id="${id}o"><stop offset="0" stop-color="#000" stop-opacity=".42"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<clipPath id="${id}k"><path d="${bodyPath}"/></clipPath><clipPath id="${id}w"><path d="${glass}"/></clipPath><clipPath id="${id}a"><rect x="0" y="0" width="320" height="${b.sill + 1}"/></clipPath>
</defs>
<ellipse cx="${(b.x0 + b.x1) / 2}" cy="${g - 1}" rx="${(b.x1 - b.x0) / 2 + 12}" ry="8" fill="url(#${id}o)"/>
<g clip-path="url(#${id}a)"><circle cx="${b.rw}" cy="${b.sill}" r="${b.r + 4.5}" fill="#0d0e10"/><circle cx="${b.fw}" cy="${b.sill}" r="${b.r + 4.5}" fill="#0d0e10"/></g>
<path d="${bodyPath}" fill="url(#${id}p)"/>
<g clip-path="url(#${id}k)">
<rect x="0" y="${b.belt + 2}" width="320" height="${(H * 0.42).toFixed(1)}" fill="url(#${id}s)"/>
<rect x="0" y="${(b.belt + H * 0.5).toFixed(1)}" width="320" height="${(H * 0.5 + 6).toFixed(1)}" fill="url(#${id}u)"/>
${crease}${trimLow}${lights}${seams}${dirt}
<path d="${upper}" fill="none" stroke="${lt}" stroke-width="2" stroke-opacity=".65"/>
</g>
<path d="${glass}" fill="url(#${id}g)"/>
<g clip-path="url(#${id}w)"><path d="M${b.c - 6},${b.belt}L${b.c + 22},${b.roof - 2}h12L${b.c + 6},${b.belt}Z" fill="#fff" opacity=".16"/><path d="M${b.a - 30},${b.belt}L${b.a - 6},${b.roof - 2}h5L${b.a - 25},${b.belt}Z" fill="#fff" opacity=".12"/></g>
${trim}${pillars}${handles}${mirror}${chrome}${flares}${extras}
${wheel(b.rw, b.sill, b.r, style, dark, caliper, id)}${wheel(b.fw, b.sill, b.r, style, dark, caliper, id)}
<ellipse cx="${b.rw}" cy="${g}" rx="${b.r * 0.85}" ry="1.8" fill="#000" opacity=".45"/><ellipse cx="${b.fw}" cy="${g}" rx="${b.r * 0.85}" ry="1.8" fill="#000" opacity=".45"/>
${sign}</svg>`;
  }

  // Ekspertiz şeması: üstten, ön yukarıda. Durum: o orijinal, b boyalı, d değişen, h hasarlı, ? bilinmiyor
  const PARTS = [
    ['onTampon', 'Ön tampon', 20, 0, 100, 14], ['kaput', 'Kaput', 30, 16, 80, 60], ['tavan', 'Tavan', 30, 100, 80, 70], ['bagaj', 'Bagaj', 30, 190, 80, 52], ['arkaTampon', 'Arka tampon', 20, 244, 100, 14],
    ['solOnCamurluk', 'Sol ön çamurluk', 0, 18, 28, 56], ['solOnKapi', 'Sol ön kapı', 0, 76, 28, 58], ['solArkaKapi', 'Sol arka kapı', 0, 136, 28, 54], ['solArkaCamurluk', 'Sol arka çamurluk', 0, 192, 28, 50],
    ['sagOnCamurluk', 'Sağ ön çamurluk', 112, 18, 28, 56], ['sagOnKapi', 'Sağ ön kapı', 112, 76, 28, 58], ['sagArkaKapi', 'Sağ arka kapı', 112, 136, 28, 54], ['sagArkaCamurluk', 'Sağ arka çamurluk', 112, 192, 28, 50]
  ];
  const STATE = { o: ['var(--c-surface-2)', 'var(--c-text-muted)', ''], b: ['var(--c-info)', 'var(--c-on-info)', 'B'], d: ['var(--c-danger)', 'var(--c-on-danger)', 'D'], h: ['var(--c-accent)', 'var(--c-on-accent)', 'H'], '?': ['url(#hatch)', 'var(--c-text)', '?'] };
  function partDiagram(states = {}) {
    const cells = PARTS.map(([k, name, x, y, w, h]) => {
      const [fill, ink, letter] = STATE[states[k] || 'o'];
      return `<g><title>${name}</title><rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" rx="5" fill="${fill}" stroke="var(--c-bg)" stroke-width="2"/>` +
        (letter ? `<text x="${x + w / 2}" y="${y + h / 2 + 4}" text-anchor="middle" font-size="12" font-weight="800" fill="${ink}" font-family="Manrope,sans-serif">${letter}</text>` : '') + '</g>';
    }).join('');
    return `<svg viewBox="-4 -4 148 266" role="img" aria-label="Ekspertiz parça şeması" xmlns="http://www.w3.org/2000/svg">
<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="var(--c-surface)"/><line x1="0" y1="0" x2="0" y2="6" stroke="var(--c-border-input)" stroke-width="2"/></pattern></defs>
<rect x="-2" y="-2" width="144" height="262" rx="28" fill="var(--c-bg)" stroke="var(--c-border-input)" stroke-width="1.5"/>${cells}
<rect x="32" y="78" width="76" height="20" rx="4" fill="#3b4a5a" opacity=".8"/><rect x="32" y="172" width="76" height="16" rx="4" fill="#3b4a5a" opacity=".8"/></svg>`;
  }
export const CarArt = { carSVG, partDiagram, BODIES, COLORS, ERAS, PARTS, eraOf, rng, shade };
export { carSVG, partDiagram, BODIES, COLORS, ERAS, PARTS, eraOf, rng, shade };
if (typeof window !== 'undefined') window.CarArt = CarArt; // önizleme sayfası için
