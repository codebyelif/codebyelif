import { addMoney, fmtTL, gainXp, localDate, log, pick, rand, round1000, spendAd } from './core';
import { refreshListings } from './market';
import type { DayStats, GameEvent, Quest, QuestKind, SaveFile, TL, UpgradeKey } from './types';

/* Geliştirmeler (S14), günlük görevler ve reklam sandığı (S17), gün sonu raporu (S19) */

export const UPGRADES: Record<UpgradeKey, { label: string; desc: (lv: number) => string; base: number; costs: TL[] }> = {
  park: { label: 'Park yeri', desc: (lv) => `Vitrinde ${lv} araç`, base: 3, costs: [150_000, 300_000, 500_000, 800_000, 1_200_000] },
  lift: { label: 'Lift', desc: (lv) => `Aynı anda ${lv} tamir`, base: 1, costs: [120_000, 350_000] },
  acc:  { label: 'Muhasebeci', desc: (lv) => (lv ? `Faturasız satışın riski %${lv * 25} daha az artar` : 'Yok. Faturasız satışın riskini azaltır'), base: 0, costs: [100_000, 250_000, 500_000] },
  sign: { label: 'Işıklı tabela', desc: (lv) => (lv ? `Müşteri akışı +%${lv * 10}` : 'Yok. Daha çok müşteri çeker'), base: 0, costs: [80_000, 200_000, 450_000] }
};
export const upgradeMax = (k: UpgradeKey) => UPGRADES[k].base + UPGRADES[k].costs.length;
export const nextCost = (s: SaveFile, k: UpgradeKey): TL | null => UPGRADES[k].costs[s.upgrades[k] - UPGRADES[k].base] ?? null;

export function buyUpgrade(s: SaveFile, k: UpgradeKey): GameEvent[] {
  const cost = nextCost(s, k);
  if (cost === null) return [];
  if (cost > s.player.money) return [{ kind: 'bad', text: 'Kasada yeterli para yok.' }];
  addMoney(s, -cost);
  s.upgrades[k]++;
  log(s, { day: s.player.day, type: 'gelistirme', amount: -cost });
  return [{ kind: 'ok', text: `${UPGRADES[k].label} geliştirildi: ${UPGRADES[k].desc(s.upgrades[k])}.` }];
}

/** Haftalık sabit giderler: dükkân kirası büyüdükçe artar; elektrik ve su lift ve tabelayla */
export function fixedCosts(s: SaveFile): { kira: TL; fatura: TL } {
  const u = s.upgrades;
  return { kira: 12_000 + 4_000 * (u.park - 3) + 5_000 * (u.lift - 1), fatura: 2_500 + 1_000 * u.lift + 800 * u.sign };
}
export function payFixedCosts(s: SaveFile): GameEvent[] {
  const { kira, fatura } = fixedCosts(s), total = kira + fatura;
  addMoney(s, -total);
  log(s, { day: s.player.day - 1, type: 'gider', amount: -total });
  return [{ kind: 'warn', text: `Haftalık kira ve faturalar ödendi: ${fmtTL(total)}.` }];
}

export const freshDay = (s: SaveFile): DayStats => ({ sales: 0, profit: 0, bought: 0, inspected: 0, repairs: 0, faturali: 0, costs: 0, startMoney: s.player.money, startRep: s.player.rep });

/* Görevler: her gün 3 farklı tür; ödül seviyeyle büyür */
const POOL: [QuestKind, number[], number][] = [
  ['sat', [1, 2, 3], 12_000], ['al', [1, 2], 8_000], ['ekspertiz', [1, 2], 6_000],
  ['tamir', [1], 8_000], ['kar', [50_000, 100_000, 150_000], 0.15], ['fatura', [1, 2], 8_000]
];
export function rollQuests(s: SaveFile): void {
  const kinds = [...POOL];
  s.quests = [];
  for (let i = 0; i < 3; i++) {
    const [kind, targets, per] = kinds.splice(Math.floor(rand(s) * kinds.length), 1)[0];
    const target = pick(s, targets);
    s.quests.push({ kind, target, reward: round1000(per * target * (1 + 0.5 * (s.player.level - 1))), claimed: false });
  }
}
export function questLabel(q: Quest): string {
  return { sat: `${q.target} araç sat`, al: `${q.target} araç al`, ekspertiz: `${q.target} ekspertiz yaptır`, tamir: `${q.target} tamir başlat`, kar: `Bugün ${fmtTL(q.target)} kâr et`, fatura: `${q.target} faturalı satış yap` }[q.kind];
}
export function questProgress(s: SaveFile, q: Quest): number {
  const t = s.today;
  return Math.min(q.target, { sat: t.sales, al: t.bought, ekspertiz: t.inspected, tamir: t.repairs, kar: Math.max(0, t.profit), fatura: t.faturali }[q.kind]);
}
export function claimQuest(s: SaveFile, i: number): GameEvent[] {
  const q = s.quests[i];
  if (!q || q.claimed || questProgress(s, q) < q.target) return [];
  q.claimed = true;
  addMoney(s, q.reward);
  log(s, { day: s.player.day, type: 'gorev', amount: q.reward });
  return [{ kind: 'ok', text: `Görev ödülü: +${fmtTL(q.reward)}` }, ...gainXp(s, 20)];
}

/* Günlük reklam sandığı: gün içinde izlenen reklam sayısıyla açılır */
export const CHESTS = [
  { at: 3, name: 'Bronz sandık', money: 5_000, xp: 5, rep: 0 },
  { at: 6, name: 'Gümüş sandık', money: 10_000, xp: 10, rep: 0 },
  { at: 10, name: 'Altın sandık', money: 20_000, xp: 20, rep: 1 }
];
export const adsToday = (s: SaveFile, today = localDate()) => (s.ads.date === today ? Object.values(s.ads.counts).reduce((a, b) => a + b, 0) : 0);
/** Sandık parası seviyeyle yavaş büyür: seviye başına +%25 */
export const chestMoney = (s: SaveFile, i: number) => round1000(CHESTS[i].money * (1 + 0.25 * (s.player.level - 1)));
export const chestClaimed = (s: SaveFile, i: number, today = localDate()) => s.ads.date === today && (s.ads.chests ?? []).includes(i);
export function claimChest(s: SaveFile, i: number, today = localDate()): GameEvent[] {
  const c = CHESTS[i];
  if (!c || chestClaimed(s, i, today) || adsToday(s, today) < c.at) return [];
  s.ads.chests = [...(s.ads.chests ?? []), i];
  const money = chestMoney(s, i);
  addMoney(s, money);
  log(s, { day: s.player.day, type: 'reklam', amount: money });
  if (c.rep) s.player.rep = Math.min(100, s.player.rep + c.rep);
  return [{ kind: 'ok', text: `${c.name}: +${fmtTL(money)}${c.rep ? ', itibar +1' : ''}` }, ...gainXp(s, c.xp)];
}

/* Gün sonu raporu ve bonusu (reklam): günün net kârının %20'si, seviye başına en fazla 30.000 TL */
export const DAY_BONUS_RATE = 0.2;
export const dayBonus = (s: SaveFile, profit: TL, costs: TL): TL => Math.min(round1000(Math.max(0, profit - costs) * DAY_BONUS_RATE), 30_000 * s.player.level);
export function makeReport(s: SaveFile): void {
  const t = s.today;
  s.report = { day: s.player.day, sales: t.sales, profit: t.profit, costs: t.costs, money: s.player.money - t.startMoney, rep: s.player.rep - t.startRep, bonus: dayBonus(s, t.profit, t.costs), bonusClaimed: false, news: null, events: [] };
}
export function claimDayBonus(s: SaveFile, today = localDate()): GameEvent[] {
  const r = s.report;
  if (!r || r.bonusClaimed || r.bonus <= 0 || !spendAd(s, 'gunSonu', today)) return [];
  r.bonusClaimed = true;
  addMoney(s, r.bonus);
  log(s, { day: s.player.day, type: 'reklam', amount: r.bonus });
  return [{ kind: 'ok', text: `Gün sonu bonusu: +${fmtTL(r.bonus)}` }];
}
export const closeReport = (s: SaveFile): GameEvent[] => { s.report = null; return []; };

/** Reklam: günün ilanları yenilenir (pazarlık sürerken olmaz) */
export function refreshByAd(s: SaveFile, today = localDate()): GameEvent[] {
  if (s.deal || !spendAd(s, 'ilanYenile', today)) return [];
  refreshListings(s);
  return [{ kind: 'ok', text: `${s.listings.length} yeni ilan düştü.` }];
}
