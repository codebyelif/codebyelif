/* Prosedürel araç çizimi (yandan görünüş) ve ekspertiz parça şeması (üstten).
   Telifsiz, özgün; hiçbir gerçek modeli, fotoğrafı ya da başka oyunu taklit etmez. Oyun ve önizleme aynı dosyayı ES modülü olarak kullanır. */
  const GY = 120; // zemin çizgisi
  /* Gövde profilleri (modern taban). pts: [x, y, köşe yarıçapı]; arka alttan başlar, tavandan geçer, ön alt köşede biter.
     glass: yan cam [arka alt, arka üst, ön üst, ön alt]. b: B direği, q: arka çeyrek cam direği, door: arka kapı kenarı (x). */
  const BODIES = {
    sedan:   { label: 'Sedan', rw: 84, fw: 244, r: 19, sill: 110, doors: 2, b: 150, q: 0, door: 98,
      pts: [[24, 110, 4], [20, 90, 10], [23, 70, 5], [72, 65, 8], [114, 40, 16], [146, 36, 40], [178, 39, 14], [214, 64, 5], [290, 76, 8], [300, 89, 9], [297, 110, 4]],
      glass: [[94, 63], [120, 43], [176, 42], [206, 63]] },
    hatch:   { label: 'Hatchback', rw: 92, fw: 240, r: 18, sill: 110, doors: 2, b: 140, q: 96, door: 100,
      pts: [[44, 110, 4], [40, 88, 8], [42, 64, 6], [50, 52, 6], [80, 38, 16], [150, 35, 40], [176, 38, 14], [210, 63, 5], [284, 75, 8], [296, 88, 9], [293, 110, 4]],
      glass: [[64, 62], [82, 42], [174, 41], [203, 62]] },
    suv:     { label: 'SUV', rw: 82, fw: 244, r: 21, sill: 106, doors: 2, b: 150, q: 92, door: 96, tall: true,
      pts: [[28, 106, 4], [24, 82, 8], [26, 56, 6], [32, 30, 10], [110, 25, 60], [182, 26, 14], [216, 57, 6], [288, 65, 10], [298, 80, 10], [295, 106, 4]],
      glass: [[40, 55], [42, 33], [178, 30], [210, 55]] },
    pickup:  { label: 'Pikap', rw: 74, fw: 248, r: 21, sill: 106, doors: 1, b: 0, q: 0, door: 128, tall: true,
      pts: [[24, 106, 4], [20, 82, 6], [22, 60, 3], [120, 60, 2], [124, 31, 8], [176, 28, 14], [214, 59, 6], [290, 65, 10], [300, 80, 10], [297, 106, 4]],
      glass: [[132, 58], [134, 35], [173, 33], [206, 58]] },
    sport:   { label: 'Spor', rw: 84, fw: 246, r: 19, sill: 112, doors: 1, b: 0, q: 0, door: 110,
      pts: [[24, 112, 4], [20, 95, 10], [22, 79, 6], [64, 73, 10], [118, 47, 30], [150, 43, 40], [176, 47, 14], [214, 73, 5], [292, 85, 10], [300, 97, 9], [297, 112, 4]],
      glass: [[104, 71], [124, 50], [174, 50], [206, 71]] },
    classic: { label: 'Klasik', rw: 80, fw: 238, r: 16, sill: 110, doors: 2, b: 140, q: 0, door: 92, boxy: true,
      pts: [[24, 110, 2], [22, 90, 3], [24, 72, 3], [74, 70, 3], [106, 42, 6], [172, 41, 6], [204, 68, 3], [292, 72, 3], [296, 86, 4], [294, 110, 2]],
      glass: [[88, 69], [110, 45], [170, 44], [198, 68]] }
  };
  const COLORS = [
    ['Beyaz', '#f4f4f2'], ['Gümüş', '#b9bec6'], ['Siyah', '#24262b'], ['Kırmızı', '#c4302b'], ['Lacivert', '#23396b'],
    ['Füme', '#5b6068'], ['Bej', '#c9b38f'], ['Yeşil', '#2f6b4f'], ['Sarı', '#f2c230'], ['Turuncu', '#e0702a']
  ];
  /* Dönem dili: köşe yumuşaklığı, cam çizgisi, jant boyu, far, tampon ve krom */
  const ERAS = {
    klasik: { label: '1975–1995', round: 0.45, dr: -2, glass: 3 },
    y2k:    { label: '1996–2012', round: 1.3, dr: -1, glass: 0 },
    modern: { label: '2013 ve sonrası', round: 1, dr: 0, glass: -1 }
  };
  const eraOf = (year) => (year < 1996 ? 'klasik' : year < 2013 ? 'y2k' : 'modern');
  const rng = (s) => () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6D2B79F5 | 0, s = s + Math.imul(s ^ (s >>> 7), 61 | s) ^ s, ((s ^ (s >>> 14)) >>> 0) / 4294967296));
  const shade = (hex, k) => { // k<0 koyulaştır, k>0 aç
    const n = parseInt(hex.slice(1), 16), f = (c) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
    return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((c) => f(c).toString(16).padStart(2, '0')).join('');
  };
  const f2 = (p) => p[0].toFixed(1) + ',' + p[1].toFixed(1);
  // Köşe yarıçaplı yol: her köşe kendi yarıçapıyla yuvarlanır (kapalı ya da açık)
  function rpath(pts, scale, closed) {
    const n = pts.length, corner = (i) => {
      const [x, y, rad = 0] = pts[i], p = pts[(i - 1 + n) % n], q = pts[(i + 1) % n];
      const l1 = Math.hypot(x - p[0], y - p[1]), l2 = Math.hypot(q[0] - x, q[1] - y), k = Math.min(rad * scale, l1 / 2, l2 / 2);
      return [[x + (p[0] - x) * k / l1, y + (p[1] - y) * k / l1], [x + (q[0] - x) * k / l2, y + (q[1] - y) * k / l2]];
    };
    if (closed) {
      let d = '';
      for (let i = 0; i < n; i++) { const [a, c] = corner(i); d += (i ? 'L' : 'M') + f2(a) + 'Q' + pts[i][0] + ',' + pts[i][1] + ' ' + f2(c); }
      return d + 'Z';
    }
    let d = 'M' + f2(pts[0]);
    for (let i = 1; i < n - 1; i++) { const [a, c] = corner(i); d += 'L' + f2(a) + 'Q' + pts[i][0] + ',' + pts[i][1] + ' ' + f2(c); }
    return d + 'L' + f2(pts[n - 1]);
  }
  const pol = (cx, cy, rad, deg) => [cx + Math.cos(deg * Math.PI / 180) * rad, cy + Math.sin(deg * Math.PI / 180) * rad].map((v) => v.toFixed(2)).join(',');
  const wedge = (cx, cy, rin, rout, a, win, wout) =>
    `M${pol(cx, cy, rin, a - win)}L${pol(cx, cy, rout, a - wout)}A${rout.toFixed(2)},${rout.toFixed(2)} 0 0 1 ${pol(cx, cy, rout, a + wout)}L${pol(cx, cy, rin, a + win)}A${rin.toFixed(2)},${rin.toFixed(2)} 0 0 0 ${pol(cx, cy, rin, a - win)}Z`;
  const disc = (x, y, rr) => `M${(x - rr).toFixed(2)},${y}a${rr.toFixed(2)},${rr.toFixed(2)} 0 1,0 ${(2 * rr).toFixed(2)},0a${rr.toFixed(2)},${rr.toFixed(2)} 0 1,0 ${(-2 * rr).toFixed(2)},0Z`;

  /* Tekerlek: lastik, yanak parlaması, fren diski ve kaliper, delikli jant yüzü, bijon, göbek, çamurluk gölgesi */
  function wheel(x, y, R, w, id) {
    const rr = R * (w.style === 'hubcap' ? 0.64 : w.big ? 0.76 : 0.7);
    let s = `<circle cx="${x}" cy="${y}" r="${R}" fill="url(#${id}T)"/>` +
      `<path d="M${pol(x, y, R - 2.2, 200)}A${R - 2.2},${R - 2.2} 0 0 1 ${pol(x, y, R - 2.2, 300)}" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="2"/>` +
      `<circle cx="${x}" cy="${y}" r="${(rr * 0.97).toFixed(1)}" fill="#141619"/>`;
    let holes = '';
    if (w.style === 'hubcap') {
      for (let i = 0; i < 8; i++) holes += wedge(x, y, rr * 0.7, rr * 0.84, i * 45 + 22, 9, 8);
      return s + `<path d="${disc(x, y, rr)}${holes}" fill="url(#${id}C)" fill-rule="evenodd"/><path d="${holes}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width=".6"/>` +
        `<circle cx="${x}" cy="${y}" r="${(rr * 0.55).toFixed(1)}" fill="none" stroke="#8e949c" stroke-width=".9"/><circle cx="${x}" cy="${y}" r="${(rr * 0.24).toFixed(1)}" fill="url(#${id}C)" stroke="#7d838b" stroke-width=".6"/>` +
        `<circle cx="${x}" cy="${y}" r="${R + 0.5}" fill="url(#${id}W)"/>`;
    }
    s += `<circle cx="${x}" cy="${y}" r="${(rr * 0.7).toFixed(1)}" fill="url(#${id}M)"/><circle cx="${x}" cy="${y}" r="${(rr * 0.34).toFixed(1)}" fill="#3d4147"/>`;
    if (w.drilled) for (let i = 0; i < 12; i++) s += `<circle cx="${pol(x, y, rr * 0.54, i * 30).split(',')[0]}" cy="${pol(x, y, rr * 0.54, i * 30).split(',')[1]}" r=".7" fill="#2a2d31"/>`;
    s += `<path d="${wedge(x, y, rr * 0.46, rr * 0.8, -46, 21, 21)}" fill="${w.caliper}" stroke="${shade(w.caliper, -0.4)}" stroke-width=".6"/>` +
      `<path d="${wedge(x, y, rr * 0.5, rr * 0.62, -46, 14, 14)}" fill="#fff" opacity=".18"/>`;
    const st = w.style;
    if (st === 'five') for (let i = 0; i < 5; i++) holes += wedge(x, y, rr * 0.32, rr * 0.86, i * 72 - 54, 15, 23);
    if (st === 'multi') for (let i = 0; i < 10; i++) holes += wedge(x, y, rr * 0.34, rr * 0.87, i * 36, 6.5, 10);
    if (st === 'y') for (let i = 0; i < 5; i++) holes += wedge(x, y, rr * 0.34, rr * 0.87, i * 72 + 36, 13, 19) + wedge(x, y, rr * 0.58, rr * 0.87, i * 72, 3.5, 6);
    if (st === 'mesh') for (let i = 0; i < 14; i++) holes += wedge(x, y, rr * 0.52, rr * 0.87, i * 25.7, 5, 7) + wedge(x, y, rr * 0.3, rr * 0.47, i * 25.7 + 12.85, 6, 7);
    if (st === 'turbine') for (let i = 0; i < 7; i++) holes += `M${pol(x, y, rr * 0.33, i * 51.4)}Q${pol(x, y, rr * 0.7, i * 51.4 + 8)} ${pol(x, y, rr * 0.87, i * 51.4 + 34)}A${(rr * 0.87).toFixed(2)},${(rr * 0.87).toFixed(2)} 0 0 1 ${pol(x, y, rr * 0.87, i * 51.4 + 46)}Q${pol(x, y, rr * 0.6, i * 51.4 + 30)} ${pol(x, y, rr * 0.33, i * 51.4 + 16)}Z`;
    const face = w.dark ? 'D' : 'R';
    s += `<path d="${disc(x, y, rr)}${holes}" fill="url(#${id}${face})" fill-rule="evenodd"/><path d="${holes}" fill="none" stroke="#000" stroke-opacity=".38" stroke-width=".7"/>` +
      `<circle cx="${x}" cy="${y}" r="${(rr - 0.6).toFixed(1)}" fill="none" stroke="url(#${id}L)" stroke-width="${(rr * 0.09).toFixed(2)}"/>`;
    for (let i = 0; i < 5; i++) { const [px, py] = pol(x, y, rr * 0.26, i * 72 - 90).split(','); s += `<circle cx="${px}" cy="${py}" r=".75" fill="${w.dark ? '#8a8f96' : '#6f757c'}"/>`; }
    return s + `<circle cx="${x}" cy="${y}" r="${(rr * 0.16).toFixed(1)}" fill="url(#${id}${face})" stroke="#000" stroke-opacity=".35" stroke-width=".6"/>` +
      `<circle cx="${x}" cy="${y}" r="${R + 0.5}" fill="url(#${id}W)"/>`;
  }

  let uid = 0;
  function carSVG(o = {}) {
    const body = BODIES[o.body] ? o.body : 'sedan', B = BODIES[body];
    const era = ERAS[o.era] ? o.era : B.boxy ? 'klasik' : 'modern', E = ERAS[era];
    const col = o.color || '#c4302b', r = rng(o.seed || 7), id = 'c' + (++uid);
    const R = B.r + E.dr, wy = GY - R, ra = R + 5, sill = B.sill, round = B.boxy ? Math.min(E.round, 0.6) : E.round;
    const pts = B.pts, x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0])), top = Math.min(...pts.map((p) => p[1]));
    const hood = pts[pts.length - 3], tail = pts[2];
    const G = B.glass.map((p, i) => [p[0], p[1] + (i === 0 || i === 3 ? E.glass : 0)]);
    const belt = Math.max(G[0][1], G[3][1]) + 1, gTop = Math.min(G[1][1], G[2][1]);
    const hz = belt + (sill - belt) * 0.3; // omuz çizgisi: üstte gök, altta zemin yansıması
    const dx = Math.sqrt(ra * ra - (sill - wy) ** 2);
    const arch = (x) => `L${(x + dx).toFixed(1)},${sill}A${ra},${ra} 0 1 0 ${(x - dx).toFixed(1)},${sill}`;
    const upper = rpath(pts, round, false);
    const bodyPath = upper + arch(B.fw) + arch(B.rw) + 'Z';
    const glass = rpath(G.map((p, i) => [p[0], p[1], [2, 10, 10, 3][i]]), era === 'klasik' ? 0.4 : 1, true);
    const dk = shade(col, -0.5), lt = shade(col, 0.6);
    const tall = !!B.tall;

    // Seede bağlı ayrıntılar
    const style = era === 'klasik' ? (r() < 0.8 ? 'hubcap' : 'five') : (era === 'y2k' ? ['five', 'y', 'multi'] : ['multi', 'y', 'mesh', 'turbine', 'five'])[Math.floor(r() * (era === 'y2k' ? 3 : 5))];
    const dark = r() < (body === 'sport' ? 0.7 : era === 'modern' ? 0.35 : 0.1);
    const caliper = (body === 'sport' && r() < 0.75) || (era === 'modern' && r() < 0.25) ? (r() < 0.75 ? '#c8302b' : '#e8b324') : '#62666d';
    const w = { style, dark, caliper, big: body === 'sport' || (era === 'modern' && r() < 0.5), drilled: body === 'sport' };
    const blackRoof = era === 'modern' && body !== 'pickup' && r() < 0.2;
    const chromeTrim = era === 'klasik' || r() < (era === 'y2k' ? 0.5 : 0.35);
    const mirrorBlack = era === 'modern' && r() < 0.4;

    // Boya: dikey ışık, omuzda keskin ufuk çizgisi, altta zemin yansıması
    const off = (y) => Math.min(1, Math.max(0, (y - top) / (sill - top))).toFixed(3);
    const paint = `<linearGradient id="${id}P" gradientUnits="userSpaceOnUse" x1="0" y1="${top}" x2="0" y2="${sill}">` +
      `<stop offset="0" stop-color="${shade(col, 0.4)}"/><stop offset="${off(belt - 2)}" stop-color="${shade(col, 0.2)}"/>` +
      `<stop offset="${off(hz - 0.5)}" stop-color="${shade(col, 0.1)}"/><stop offset="${off(hz)}" stop-color="${shade(col, -0.18)}"/>` +
      `<stop offset="${off(hz + (sill - hz) * 0.4)}" stop-color="${col}"/><stop offset="1" stop-color="${shade(col, -0.55)}"/></linearGradient>`;

    // Camlar: içerde koltuk başlıkları ve direksiyon silueti, yansıma şeritleri
    const gh = belt - gTop, hr = (x) => `<rect x="${x}" y="${(gTop + gh * 0.28).toFixed(1)}" width="8" height="${(gh * 0.34).toFixed(1)}" rx="3" fill="#3b4652" opacity=".6"/>`;
    let cabin = hr(B.doors === 2 ? B.b + 12 : G[0][0] + 22) + (B.doors === 2 ? hr((B.door + B.b) / 2 - 4) : '') +
      `<ellipse cx="${G[3][0] - 16}" cy="${(belt - gh * 0.28).toFixed(1)}" rx="2.2" ry="${(gh * 0.24).toFixed(1)}" fill="none" stroke="#3b4652" stroke-width="2" opacity=".6"/>`;
    cabin += `<rect x="0" y="${gTop}" width="320" height="${(gh * 0.45).toFixed(1)}" fill="url(#${id}K)"/>` +
      `<path d="M${G[1][0] + 4},${belt}L${G[1][0] + 26},${gTop - 2}h12L${G[1][0] + 16},${belt}Z" fill="#fff" opacity=".14"/>` +
      `<path d="M${G[2][0] - 36},${belt}L${G[2][0] - 10},${gTop - 2}h6L${G[2][0] - 30},${belt}Z" fill="#fff" opacity=".11"/>`;
    const pil = (x, wd) => `<rect x="${x - wd / 2}" y="${gTop - 2}" width="${wd}" height="${gh + 3}" fill="${era === 'klasik' ? shade(col, -0.15) : '#101317'}"/><rect x="${x - wd / 2}" y="${gTop - 2}" width=".7" height="${gh + 3}" fill="#fff" opacity=".22"/>`;
    const pillars = (B.b ? pil(B.b, era === 'klasik' ? 3.5 : 4) : '') + (B.q ? pil(B.q, 5) : '');

    // Kapı aralıkları (koyu + açık çift çizgi), kollar, depo kapağı, yan sinyal
    const gap = (d) => `<path d="${d}" fill="none" stroke="${dk}" stroke-opacity=".8" stroke-width=".9"/><path d="${d}" fill="none" stroke="${lt}" stroke-opacity=".35" stroke-width=".7" transform="translate(.9 0)"/>`;
    const aB = G[3][0] + 6;
    let seams = gap(`M${aB},${belt}Q${aB + 3},${(belt + sill) / 2} ${aB - 1},${sill - 4}`);
    if (B.doors === 2) seams += gap(`M${B.b},${belt}V${sill - 4}`) + gap(`M${B.door},${belt}Q${B.door - 3},${(belt + sill) / 2} ${B.rw + ra + 3},${sill - 4}`);
    else seams += gap(`M${B.door},${belt}Q${B.door - 3},${(belt + sill) / 2} ${Math.max(B.door - 4, B.rw + ra + 3)},${sill - 4}`);
    if (body === 'pickup') seams += gap(`M${pts[3][0] + 1},${pts[3][1] + 2}V${sill - 5}`) + gap(`M${x0 + 5},${tail[1] + 2}V${sill - 6}`);
    const hy = belt + 7;
    const handle = (x) => era === 'klasik' ? `<rect x="${x}" y="${hy}" width="9" height="2.6" rx="1.3" fill="url(#${id}C)"/>`
      : era === 'y2k' ? `<rect x="${x}" y="${hy}" width="10" height="3" rx="1.5" fill="url(#${id}P)" stroke="${dk}" stroke-width=".7"/><rect x="${x + 1}" y="${hy + 3.2}" width="8" height="1" rx=".5" fill="#000" opacity=".25"/>`
      : `<rect x="${x}" y="${hy + 0.5}" width="11" height="1.8" rx=".9" fill="${dk}"/><rect x="${x}" y="${hy}" width="11" height=".7" rx=".35" fill="#fff" opacity=".4"/>`;
    const handles = handle(B.doors === 2 ? B.b + 5 : B.door + 6) + (B.doors === 2 ? handle(B.door + 5) : '');
    const fuel = body === 'pickup' ? '' : `<rect x="${B.rw + 2}" y="${belt + 6}" width="9" height="7" rx="2" fill="none" stroke="${dk}" stroke-opacity=".6" stroke-width=".7"/>`;
    const marker = era === 'klasik' ? '' : `<rect x="${B.fw + ra + 2}" y="${(hz + 4).toFixed(1)}" width="6" height="2" rx="1" fill="#f0a030"/>`;

    // Farlar ve stoplar (gövde içinde kırpılır), parlama filtresiyle
    const fy = hood[1], ty = tail[1];
    let lights;
    if (era === 'klasik') lights = `<rect x="${x1 - 12}" y="${fy + 2}" width="11" height="9" rx="2" fill="url(#${id}C)"/><rect x="${x1 - 10.5}" y="${fy + 3.5}" width="8" height="6" rx="3" fill="url(#${id}H)"/><rect x="${x1 - 12}" y="${fy + 12}" width="11" height="3" rx="1" fill="#f0a030"/>` +
      `<rect x="${x0}" y="${ty + 3}" width="8" height="13" rx="1.5" fill="url(#${id}Q)"/><rect x="${x0}" y="${ty + 3}" width="8" height="4" rx="1" fill="#f0a030"/><rect x="${x0}" y="${ty + 12}" width="8" height="3" fill="#eceff2"/>`;
    else if (era === 'y2k') lights = `<path d="M${x1 - 26},${fy + 2}Q${x1 - 8},${fy - 0.5} ${x1},${fy + 4}L${x1},${fy + 11}Q${x1 - 15},${fy + 11} ${x1 - 26},${fy + 2}Z" fill="url(#${id}H)" stroke="#8d949c" stroke-width=".6"/><circle cx="${x1 - 9}" cy="${fy + 6}" r="2.6" fill="#fff" stroke="#b8bfc7" stroke-width=".6"/>` +
      `<rect x="${x0}" y="${ty + 2}" width="12" height="12" rx="4" fill="url(#${id}Q)"/><rect x="${x0 + 1}" y="${ty + 9}" width="9" height="3" rx="1" fill="#f3f4f6" opacity=".85"/><rect x="${x0}" y="${ty + 2}" width="12" height="7" rx="3" fill="#ff4a3d" opacity=".5" filter="url(#${id}g)"/>`;
    else lights = `<path d="M${x1 - 32},${fy + 1.5}L${x1 - 1},${fy + 3}L${x1},${fy + 9}L${x1 - 28},${fy + 7}Z" fill="#141a21"/><circle cx="${x1 - 11}" cy="${fy + 5.6}" r="2.5" fill="url(#${id}H)"/>` +
      `<path d="M${x1 - 30},${fy + 2.4}L${x1 - 2},${fy + 3.7}" stroke="#a8e1ff" stroke-width="4" opacity=".75" filter="url(#${id}g)"/><path d="M${x1 - 30},${fy + 2.4}L${x1 - 2},${fy + 3.7}" stroke="#f4fcff" stroke-width="1.3"/>` +
      `<rect x="${x0}" y="${ty + 2}" width="24" height="4" rx="1.4" fill="url(#${id}Q)"/><rect x="${x0}" y="${ty + 1}" width="24" height="6" rx="3" fill="#ff3b30" opacity=".55" filter="url(#${id}g)"/><rect x="${x0}" y="${ty + 3.3}" width="24" height=".8" fill="#ffd7d2"/>`;

    // Tampon, eşik ve kaplamalar
    let lower = `<rect x="0" y="${sill - 7}" width="320" height="8" fill="url(#${id}U)"/>`;
    if (era === 'modern') lower += `<rect x="${x1 - 24}" y="${sill - 11}" width="20" height="6" rx="2" fill="#16191d"/><path d="M${x1 - 22},${sill - 8}H${x1 - 6}" stroke="#3a3e44" stroke-width=".8"/><rect x="${x0 - 1}" y="${sill - 7}" width="28" height="8" fill="#1a1d21"/><rect x="${x0 + 6}" y="${sill - 4}" width="5" height="2" rx="1" fill="#9aa0a7"/>`;
    if (era === 'y2k') lower += `<rect x="${x1 - 20}" y="${sill - 8}" width="21" height="9" fill="#24272c"/><rect x="${x0 - 1}" y="${sill - 7}" width="20" height="8" fill="#24272c"/>` + (tall ? '' : `<rect x="${B.rw + ra + 6}" y="${(hz + 8).toFixed(1)}" width="${B.fw - B.rw - 2 * ra - 12}" height="2.6" rx="1.3" fill="#2a2d32"/>`);
    if (tall) lower += `<rect x="${B.rw + ra}" y="${sill - 9}" width="${B.fw - B.rw - 2 * ra}" height="10" fill="#202328"/>`;
    if (era === 'klasik') lower += `<path d="M${x0 + 12},${(hz + 2).toFixed(1)}H${x1 - 12}" stroke="url(#${id}C)" stroke-width="1.4"/>`;
    const chrome = era === 'klasik' ? `<rect x="${x1 - 22}" y="${sill - 12}" width="26" height="5.5" rx="2.5" fill="url(#${id}C)"/><rect x="${x0 - 4}" y="${sill - 12}" width="26" height="5.5" rx="2.5" fill="url(#${id}C)"/>` : '';
    const flares = tall ? [B.rw, B.fw].map((x) => `<path d="M${(x - dx).toFixed(1)},${sill}A${ra},${ra} 0 1 1 ${(x + dx).toFixed(1)},${sill}" fill="none" stroke="#1d2024" stroke-width="5"/>`).join('') : '';
    const lips = [B.rw, B.fw].map((x) => `<path d="M${(x - dx).toFixed(1)},${sill}A${ra},${ra} 0 1 1 ${(x + dx).toFixed(1)},${sill}" fill="none" stroke="${dk}" stroke-opacity=".7" stroke-width="1.2"/>`).join('');
    const ao = [B.rw, B.fw].map((x) => `<circle cx="${x}" cy="${wy}" r="${ra + 14}" fill="url(#${id}A)"/>`).join('');
    const mirror = `<path d="M${aB - 6},${belt + 1}l2,-4" stroke="#1b1e22" stroke-width="2"/><path d="M${aB - 13},${belt - 3}q0,-6 6,-7h6q3,0 3,3v2q0,3 -3,3h-9q-3,0 -3,-1Z" fill="${mirrorBlack ? '#16191d' : `url(#${id}P)`}" stroke="${dk}" stroke-width=".6"/><path d="M${aB - 11},${belt - 8}h8" stroke="#fff" stroke-opacity=".45" stroke-width=".8"/>`;
    let extras = '';
    if (body === 'suv') extras += `<path d="M${G[1][0] + 4},${top - 2}H${G[2][0] - 8}" stroke="#1d2024" stroke-width="2.4" stroke-linecap="round"/><path d="M${G[1][0] + 8},${top - 1}v2.5M${G[2][0] - 12},${top - 1}v2.5" stroke="#1d2024" stroke-width="2"/>`;
    if (body === 'sport') extras += `<path d="M${x0 + 2},${tail[1] - 1}l-3,-4h18l2,4Z" fill="#16191d"/>`;
    if (body === 'pickup') extras += `<path d="M${x0 + 3},${pts[3][1] + 0.5}H${pts[3][0] - 2}" stroke="#1d2024" stroke-width="2"/>`;
    if (era === 'klasik') extras += `<path d="M${B.fw + ra},${hood[1] + 1}L${B.fw + ra - 6},${hood[1] - 26}" stroke="#2b2d31" stroke-width=".8"/>`;
    const roofTone = blackRoof ? `<rect x="${G[0][0] - 12}" y="0" width="${G[3][0] - G[0][0] + 18}" height="${belt - 1}" fill="#15181c"/>` : '';

    let dirt = '';
    for (let i = 0; i < (o.dirt || 0) * 40; i++) dirt += `<circle cx="${(x0 + r() * (x1 - x0)).toFixed(1)}" cy="${(belt + r() * (sill - belt)).toFixed(1)}" r="${(0.8 + r() * 2).toFixed(1)}" fill="#6b5033" opacity=".45"/>`;
    if (o.damage) {
      const ddx = B.rw + r() * (B.fw - B.rw - 30);
      dirt += `<ellipse cx="${ddx.toFixed(1)}" cy="${belt + 18}" rx="16" ry="7" fill="${shade(col, -0.35)}" opacity=".55"/><path d="M${ddx - 22},${belt + 10}l14,5m-6,-9l18,8m-10,8l22,-4" stroke="#fff" stroke-opacity=".6" stroke-width="1.2" fill="none"/>`;
    }
    const sign = o.price ? `<g transform="translate(${G[1][0] + 6},${gTop + 4}) rotate(-3)"><rect width="46" height="22" rx="2" fill="#ffc928"/><text x="23" y="9" font-size="6.5" font-weight="800" text-anchor="middle" fill="#17191c" font-family="Manrope,sans-serif" letter-spacing=".8">SATILIK</text><text x="23" y="19" font-size="9" text-anchor="middle" fill="#17191c" font-family="Anton,Impact,sans-serif">${o.price}</text></g>` : '';
    const H = o.reflect ? 140 : 128;
    const car = `<g id="${id}car">
<g clip-path="url(#${id}a)"><circle cx="${B.rw}" cy="${wy}" r="${ra - 0.5}" fill="#0b0c0e"/><circle cx="${B.fw}" cy="${wy}" r="${ra - 0.5}" fill="#0b0c0e"/></g>
<path d="${bodyPath}" fill="url(#${id}P)"/>
<g clip-path="url(#${id}k)">
<rect x="0" y="${top}" width="320" height="${(hz - top).toFixed(1)}" fill="url(#${id}S)"/>${roofTone}
<path d="M${x0 + 16},${belt + 2.2}L${x1 - 18},${belt + 1}" stroke="url(#${id}X)" stroke-width="1.3"/>
<path d="M${x0 + 10},${(hz + (sill - hz) * 0.45).toFixed(1)}H${x1 - 10}" stroke="#fff" stroke-opacity=".08" stroke-width="3"/>
${ao}${lower}${lights}${seams}${fuel}${marker}${dirt}
<path d="${upper}" fill="none" stroke="${lt}" stroke-width="1.6" stroke-opacity=".7"/>
</g>${lips}
<path d="${glass}" fill="#0b0e12" stroke="#0b0e12" stroke-width="2.2"/><path d="${glass}" fill="url(#${id}G)"/>
<g clip-path="url(#${id}w)">${cabin}</g>${pillars}
${chromeTrim ? `<path d="${glass}" fill="none" stroke="url(#${id}C)" stroke-width="${era === 'klasik' ? 1.8 : 1.1}"/>` : ''}
${handles}${mirror}${chrome}${flares}${extras}
${wheel(B.rw, wy, R, w, id)}${wheel(B.fw, wy, R, w, id)}
</g>`;
    return `<svg viewBox="0 0 320 ${H}" role="img" aria-label="${o.label || B.label}" xmlns="http://www.w3.org/2000/svg">
<defs>${paint}
<linearGradient id="${id}S" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".18" stop-color="#fff" stop-opacity=".22"/><stop offset=".42" stop-color="#fff" stop-opacity=".03"/><stop offset=".7" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#fff" stop-opacity=".02"/></linearGradient>
<linearGradient id="${id}X" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff" stop-opacity=".85"/><stop offset=".65" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="${id}U" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>
<linearGradient id="${id}G" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6d8399"/><stop offset=".45" stop-color="#2a3541"/><stop offset="1" stop-color="#0f141a"/></linearGradient>
<linearGradient id="${id}K" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe2f2" stop-opacity=".35"/><stop offset="1" stop-color="#cfe2f2" stop-opacity="0"/></linearGradient>
<linearGradient id="${id}C" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfcfd"/><stop offset=".45" stop-color="#a1a7af"/><stop offset=".58" stop-color="#eef0f2"/><stop offset="1" stop-color="#666c74"/></linearGradient>
<linearGradient id="${id}R" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#f6f8fa"/><stop offset=".5" stop-color="#b3b9c1"/><stop offset=".75" stop-color="#e6e9ec"/><stop offset="1" stop-color="#8d939b"/></linearGradient>
<linearGradient id="${id}D" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#6a7078"/><stop offset=".5" stop-color="#2a2d32"/><stop offset=".8" stop-color="#4a4f56"/><stop offset="1" stop-color="#1e2024"/></linearGradient>
<linearGradient id="${id}L" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".5" stop-color="#fff" stop-opacity=".15"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
<linearGradient id="${id}W" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".62"/><stop offset=".32" stop-color="#000" stop-opacity=".3"/><stop offset=".55" stop-color="#000" stop-opacity="0"/></linearGradient>
<linearGradient id="${id}H" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffef6"/><stop offset="1" stop-color="#bfc7d0"/></linearGradient>
<linearGradient id="${id}Q" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6b5f"/><stop offset=".5" stop-color="#d42a20"/><stop offset="1" stop-color="#8e1712"/></linearGradient>
<radialGradient id="${id}T"><stop offset=".6" stop-color="#2e3136"/><stop offset=".92" stop-color="#17181b"/><stop offset="1" stop-color="#0c0d0f"/></radialGradient>
<radialGradient id="${id}M"><stop offset="0" stop-color="#9aa0a7"/><stop offset=".7" stop-color="#6e737a"/><stop offset="1" stop-color="#4b4f55"/></radialGradient>
<radialGradient id="${id}A"><stop offset="${(ra / (ra + 14)).toFixed(3)}" stop-color="#000" stop-opacity=".38"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<linearGradient id="${id}F" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".09"/></linearGradient>
<linearGradient id="${id}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".75" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="${id}n" maskUnits="userSpaceOnUse" x="0" y="0" width="320" height="${H}"><rect x="0" y="${GY}" width="320" height="${H - GY}" fill="url(#${id}m)"/></mask>
<filter id="${id}g" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="1.4"/></filter>
<filter id="${id}s" x="-20%" y="-300%" width="140%" height="700%"><feGaussianBlur stdDeviation="3.5"/></filter>
<filter id="${id}c2" x="-50%" y="-300%" width="200%" height="700%"><feGaussianBlur stdDeviation="1.2"/></filter>
<clipPath id="${id}k"><path d="${bodyPath}"/></clipPath><clipPath id="${id}w"><path d="${glass}"/></clipPath><clipPath id="${id}a"><rect x="0" y="0" width="320" height="${sill + 0.5}"/></clipPath>
</defs>
${o.reflect ? `<rect x="0" y="${GY - 14}" width="320" height="${H - GY + 14}" fill="url(#${id}F)"/><g mask="url(#${id}n)" opacity=".7"><use href="#${id}car" transform="matrix(1 0 0 -1 0 ${2 * GY})"/></g>` : ''}
<ellipse cx="${(x0 + x1) / 2}" cy="${GY - 1}" rx="${(x1 - x0) / 2 + 6}" ry="5" fill="#000" opacity=".42" filter="url(#${id}s)"/>
<ellipse cx="${B.rw}" cy="${GY - 0.5}" rx="${R * 0.9}" ry="2" fill="#000" opacity=".6" filter="url(#${id}c2)"/><ellipse cx="${B.fw}" cy="${GY - 0.5}" rx="${R * 0.9}" ry="2" fill="#000" opacity=".6" filter="url(#${id}c2)"/>
${car}${sign}</svg>`;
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
