import { pick, rand } from './core';
import type { Fuel, GameEvent, SaveFile, Segment } from './types';

/* Günün haberi (S16): piyasayı birkaç gün etkileyen kurgusal olaylar. Gerçek kişi ya da kurum adı yok. */

export interface NewsDef {
  id: string; title: string; text: string; days: number;
  all?: number; seg?: Partial<Record<Segment, number>>; fuel?: Partial<Record<Fuel, number>>;
  /** Müşteri akışı çarpanı */
  cust?: number;
  /** Anında etkiler */
  rep?: number; risk?: number;
}

export const NEWS: NewsDef[] = [
  { id: 'akaryakit', title: 'Akaryakıta zam geldi', text: 'Dizel pahalandı, LPG\'li araçlara ilgi arttı.', days: 3, fuel: { Dizel: 0.92, LPG: 1.08 } },
  { id: 'kur', title: 'Döviz kuru sıçradı', text: 'Sıfır araç fiyatları arttı, ikinci el de peşinden geliyor.', days: 4, all: 1.05 },
  { id: 'vergi-sifir', title: 'Sıfır araçlara yeni vergi konuşuluyor', text: 'Büyük motorlu araçların ikinci eli değer kazandı.', days: 3, seg: { SUV: 1.08, SPORT: 1.1, D: 1.05 } },
  { id: 'faiz', title: 'Taşıt kredisi faizleri düştü', text: 'Galeriye gelen müşteri sayısı arttı.', days: 2, cust: 1.3 },
  { id: 'okul', title: 'Okullar açılıyor', text: 'Aileler küçük ve ekonomik araç arıyor.', days: 3, seg: { A: 1.07, B: 1.06 } },
  { id: 'kis', title: 'Sert kış kapıda', text: 'Arazi aracı ve pikaba talep arttı.', days: 3, seg: { SUV: 1.07, PICKUP: 1.08 } },
  { id: 'tatil', title: 'Yaz tatili başladı', text: 'Uzun yola uygun aile araçları aranıyor; galeriler kalabalık.', days: 3, seg: { C: 1.05, D: 1.06 }, cust: 1.1 },
  { id: 'fuar', title: 'Şehirde klasik otomobil fuarı', text: 'Koleksiyoncular klasik araç peşinde.', days: 2, seg: { CLASSIC: 1.15 } },
  { id: 'hibrit', title: 'Hibrit araçlara teşvik', text: 'Hibritlerin ikinci el fiyatı yükseldi.', days: 4, fuel: { Hibrit: 1.1 } },
  { id: 'unlu', title: 'Ünlü bir dizi oyuncusu galerine uğradı', text: 'Sosyal medyada paylaşıldı, adın duyuldu.', days: 1, cust: 1.15, rep: 3 },
  { id: 'denetim', title: 'Maliye galericileri mercek altına aldı', text: 'Bu hafta denetim ihtimali yüksek.', days: 1, risk: 0.1 },
  { id: 'durgunluk', title: 'Piyasada durgunluk', text: 'Alıcılar temkinli, fiyatlar biraz geriledi.', days: 3, all: 0.96, cust: 0.85 }
];
export const newsById = (id: string) => NEWS.find((n) => n.id === id);

export const activeNews = (s: SaveFile) => s.news.filter((n) => n.until >= s.player.day).flatMap((n) => { const def = newsById(n.id); return def ? [{ ...n, def }] : []; });

/** Aracın değerine uygulanan haber çarpanı */
export function marketFactor(s: SaveFile, seg: Segment, fuel: Fuel): number {
  let k = 1;
  for (const { def } of activeNews(s)) k *= (def.all ?? 1) * (def.seg?.[seg] ?? 1) * (def.fuel?.[fuel] ?? 1);
  return k;
}
export const customerFactor = (s: SaveFile) => activeNews(s).reduce((k, { def }) => k * (def.cust ?? 1), 1);

const pct = (k: number) => `${k >= 1 ? '+' : '−'}%${Math.round(Math.abs(k - 1) * 100)}`;
/** Etkinin kısa özeti: "Dizel −%8 · LPG +%8 · 3 gün" */
export function newsEffect(def: NewsDef): string {
  const parts: string[] = [];
  if (def.all) parts.push(`Tüm fiyatlar ${pct(def.all)}`);
  for (const [k, v] of Object.entries(def.seg ?? {})) parts.push(`${k === 'CLASSIC' ? 'Klasik' : k === 'PICKUP' ? 'Pikap' : k === 'SPORT' ? 'Spor' : k === 'SUV' ? 'SUV' : k + ' segment'} ${pct(v!)}`);
  for (const [k, v] of Object.entries(def.fuel ?? {})) parts.push(`${k} ${pct(v!)}`);
  if (def.cust) parts.push(`Müşteri ${pct(def.cust)}`);
  if (def.rep) parts.push(`İtibar +${def.rep}`);
  if (def.risk) parts.push(`Denetim riski +%${Math.round(def.risk * 100)}`);
  return `${parts.join(' · ')} · ${def.days} gün`;
}

/** Yeni gün: süresi dolanlar düşer, %70 ihtimalle yeni haber gelir */
export function rollNews(s: SaveFile): GameEvent[] {
  s.news = s.news.filter((n) => n.until >= s.player.day);
  if (rand(s) >= 0.7) return [];
  const pool = NEWS.filter((d) => !s.news.some((n) => n.id === d.id));
  if (!pool.length) return [];
  const def = pick(s, pool);
  s.news.push({ id: def.id, day: s.player.day, until: s.player.day + def.days - 1 });
  if (def.rep) s.player.rep = Math.min(100, s.player.rep + def.rep);
  if (def.risk) s.tax.risk = Math.min(1, Math.round((s.tax.risk + def.risk) * 1000) / 1000);
  return [{ kind: 'warn', text: `Haber: ${def.title}` }];
}
