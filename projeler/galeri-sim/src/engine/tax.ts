import { addMoney, fmtTL, localDate, log, rand, round1000, spendAd } from './core';
import type { GameEvent, SaveFile, TL } from './types';

/* Satış evrakı, haftalık vergi ve Maliye denetimi (S11, S12, S13). architecture.md "Vergi" */

export const TAX_RATE = 0.2;
export const WEEK = 7;
export const saleTax = (profit: TL): TL => Math.max(0, round1000(profit * TAX_RATE));
/** Faturasız satışın riske eklediği pay. Her araç satışı noterden geçer; faturasız satış kayıtlarda iz bırakır. */
export const riskAdd = (price: TL, acc = 0) => (0.06 + price / 25_000_000) * (1 - 0.25 * acc);
/** Yakalanınca ceza: kaçan verginin 3 katı (vergi ziyaı ve kaçakçılık cezası birlikte) */
export const FINE_X = 3;
/** Haftalık denetim olasılığı en fazla %60 */
export const auditChance = (s: SaveFile) => Math.min(s.tax.risk, 0.6);
/** Hafta sonuna kalan gün (bugün dahil) */
export const daysToWeekEnd = (s: SaveFile) => WEEK - ((s.player.day - 1) % WEEK);
const r3 = (v: number) => Math.round(v * 1000) / 1000;

/** Kapanan satışın evrakı. Seçilmezse faturalı sayılır. */
export function choosePaper(s: SaveFile, paper: 'fatura' | 'faturasiz'): GameEvent[] {
  const d = s.deal;
  if (!d || d.side !== 'sell' || d.result !== 'deal' || d.paper) return [];
  const car = s.cars[d.carId], price = d.price ?? 0;
  d.paper = paper;
  const tax = saleTax(price - car.boughtFor - car.spent);
  if (paper === 'fatura') {
    s.tax.pending += tax;
    s.today.faturali++;
    return tax ? [{ kind: 'ok', text: `Fatura kesildi. ${fmtTL(tax)} vergi hafta sonunda ödenecek.` }] : [];
  }
  s.tax.evaded += tax;
  s.tax.risk = Math.min(1, r3(s.tax.risk + riskAdd(price, s.upgrades.acc)));
  return [{ kind: 'warn', text: `Faturasız sattın. Denetim riski %${Math.round(auditChance(s) * 100)}.` }];
}

/** Hafta sonu: vergi ödenir, denetim o haftanın faturasız kayıtlarına bakar. Temiz geçen haftada risk yarıya iner. */
export function weekEnd(s: SaveFile): GameEvent[] {
  const ev: GameEvent[] = [];
  if (s.tax.pending > 0) {
    addMoney(s, -s.tax.pending);
    log(s, { day: s.player.day - 1, type: 'vergi', amount: -s.tax.pending });
    ev.push({ kind: 'ok', text: `Haftalık vergi ödendi: ${fmtTL(s.tax.pending)}.` });
    s.tax.pending = 0;
  }
  if (s.tax.evaded > 0 && rand(s) < auditChance(s)) {
    s.audit = { fine: round1000(s.tax.evaded * FINE_X), evaded: s.tax.evaded };
    s.tax.evaded = 0;
    s.tax.risk = 0;
    s.player.rep = Math.max(0, s.player.rep - 10);
    ev.push({ kind: 'bad', text: 'Maliye denetimi! Faturasız satışlar ortaya çıktı.' });
  } else {
    s.tax.risk = r3(s.tax.risk * 0.5);
    s.tax.evaded = 0;
  }
  return ev;
}

/** Cezayı öde; avukat (reklam) cezayı yarıya indirir. Para eksiye düşebilir: alım durur, satış sürer. */
export function resolveAudit(s: SaveFile, lawyer = false, today = localDate()): GameEvent[] {
  if (!s.audit) return [];
  if (lawyer && !spendAd(s, 'avukat', today)) return [];
  const fine = lawyer ? round1000(s.audit.fine / 2) : s.audit.fine;
  addMoney(s, -fine);
  log(s, { day: s.player.day, type: 'ceza', amount: -fine });
  s.audit = null;
  return [{ kind: 'warn', text: `Ceza ödendi: ${fmtTL(fine)}.${lawyer ? ' Avukat yarısını kurtardı.' : ''}` }];
}
