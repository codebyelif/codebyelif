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

  let uid = 0;
  function carSVG(o = {}) {
    const b = BODIES[o.body] || BODIES.sedan, col = o.color || '#c4302b', r = rng(o.seed || 7), id = 'c' + (++uid);
    const t = b.boxy ? 0.18 : 0.38;
    const top = [[b.x0, b.bump], [b.x0 + 2, b.deck], [b.trunk, b.belt - 2], [b.c, b.roof], [b.a, b.roof], [b.aB, b.belt], [b.hood, b.hoodY], [b.x1, b.bump]];
    if (o.body === 'pickup') top.splice(2, 1, [b.trunk - 6, b.deck], [b.trunk, b.deck]);
    const arch = (x) => `L${x + b.r + 5},${b.sill}A${b.r + 5},${b.r + 5} 0 0 0 ${x - b.r - 5},${b.sill}`;
    const upper = openPath(top, t);
    const bodyPath = upper + `L${b.x1 - 2},${b.sill}` + arch(b.fw) + arch(b.rw) + `L${b.x0 + 2},${b.sill}Z`;
    const glass = smooth([[b.trunk + 8, b.belt - 3], [b.c + 4, b.roof + 6], [b.a - 2, b.roof + 6], [b.aB - 7, b.belt - 3]], 0.3);
    const bx = Math.round((b.c + b.a) / 2) + 6;
    const wheel = (x) => `<circle cx="${x}" cy="${b.sill}" r="${b.r}" fill="#1b1c1f"/><circle cx="${x}" cy="${b.sill}" r="${b.r * 0.56}" fill="#c9ccd1"/>` +
      [0, 72, 144, 216, 288].map((a) => `<line x1="${x}" y1="${b.sill}" x2="${(x + Math.cos(a * Math.PI / 180) * b.r * 0.5).toFixed(1)}" y2="${(b.sill + Math.sin(a * Math.PI / 180) * b.r * 0.5).toFixed(1)}" stroke="#8d9198" stroke-width="2.2"/>`).join('') +
      `<circle cx="${x}" cy="${b.sill}" r="3" fill="#5b6068"/>`;
    let extra = '';
    for (let i = 0; i < (o.dirt || 0) * 40; i++) extra += `<circle cx="${(b.x0 + r() * (b.x1 - b.x0)).toFixed(1)}" cy="${(b.belt + r() * (b.sill - b.belt)).toFixed(1)}" r="${(0.8 + r() * 2).toFixed(1)}" fill="#6b5033" opacity=".45"/>`;
    if (o.damage) {
      const dx = b.rw + r() * (b.fw - b.rw - 30);
      extra += `<ellipse cx="${dx.toFixed(1)}" cy="${b.belt + 18}" rx="16" ry="7" fill="${shade(col, -0.35)}" opacity=".55"/>` +
        `<path d="M${dx - 22},${b.belt + 10}l14,5m-6,-9l18,8m-10,8l22,-4" stroke="#fff" stroke-opacity=".6" stroke-width="1.2" fill="none"/>`;
    }
    const sign = o.price ? `<g transform="translate(${b.c + 10},${b.roof + 10}) rotate(-3)"><rect width="46" height="22" rx="2" fill="#ffc928"/><text x="23" y="9" font-size="6.5" font-weight="800" text-anchor="middle" fill="#17191c" font-family="Manrope,sans-serif" letter-spacing=".8">SATILIK</text><text x="23" y="19" font-size="9" text-anchor="middle" fill="#17191c" font-family="Anton,Impact,sans-serif">${o.price}</text></g>` : '';
    return `<svg viewBox="0 0 320 130" role="img" aria-label="${o.label || b.label}" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe3f3"/><stop offset="1" stop-color="#3b4a5a"/></linearGradient>
<clipPath id="${id}k"><path d="${bodyPath}"/></clipPath></defs>
<ellipse cx="160" cy="${b.sill + b.r - 1}" rx="${(b.x1 - b.x0) / 2 + 6}" ry="6" fill="#000" opacity=".22"/>
<path d="${bodyPath}" fill="${col}"/>
<g clip-path="url(#${id}k)"><rect x="0" y="${b.belt + (b.sill - b.belt) * 0.55}" width="320" height="60" fill="${shade(col, -0.22)}"/>${extra}</g>
<path d="${upper}" fill="none" stroke="${shade(col, 0.45)}" stroke-width="2" stroke-opacity=".7" clip-path="url(#${id}k)"/>
<path d="${glass}" fill="url(#${id}g)"/><path d="M${bx},${b.roof + 4}V${b.sill - 6}" stroke="${shade(col, -0.4)}" stroke-width="3"/>
<rect x="${bx + 8}" y="${b.belt + 6}" width="12" height="3" rx="1.5" fill="${shade(col, -0.4)}"/>
<rect x="${b.x1 - 14}" y="${b.hoodY + 3}" width="12" height="7" rx="3" fill="#fff7d6"/><rect x="${b.x0 + 1}" y="${b.deck + 4}" width="6" height="10" rx="2" fill="#d23a2e"/>
${b.boxy ? `<rect x="${b.x0 - 2}" y="${b.bump}" width="${b.x1 - b.x0 + 4}" height="4" rx="2" fill="#d9dce0"/>` : ''}
${wheel(b.rw)}${wheel(b.fw)}${sign}</svg>`;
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
export const CarArt = { carSVG, partDiagram, BODIES, COLORS, PARTS, rng, shade };
export { carSVG, partDiagram, BODIES, COLORS, PARTS, rng, shade };
if (typeof window !== 'undefined') window.CarArt = CarArt; // önizleme sayfası için
