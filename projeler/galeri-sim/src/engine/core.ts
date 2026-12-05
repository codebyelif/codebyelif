import type { GameEvent, SaveFile, TL, Tx } from './types';

/** mulberry32: durum kayıtta tutulur, yeniden yükleme zarı değiştirmez */
export function rand(s: { rng: number }): number {
  let t = (s.rng = (s.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const between = (s: { rng: number }, a: number, b: number) => a + rand(s) * (b - a);
export const int = (s: { rng: number }, a: number, b: number) => Math.floor(between(s, a, b + 1));
export const pick = <T>(s: { rng: number }, list: readonly T[]): T => list[Math.floor(rand(s) * list.length)];
export function weighted<T>(s: { rng: number }, items: readonly [T, number][]): T {
  let r = rand(s) * items.reduce((a, [, w]) => a + w, 0);
  for (const [v, w] of items) if ((r -= w) <= 0) return v;
  return items[items.length - 1][0];
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const round1000 = (v: number): TL => Math.round(v / 1000) * 1000;

export function addMoney(s: SaveFile, delta: number): void {
  const next = s.player.money + Math.round(delta);
  if (!Number.isSafeInteger(next)) throw new Error('Para sınır dışı: ' + next);
  s.player.money = next;
}

export function newId(s: SaveFile, prefix: string): string {
  return prefix + (s.nextId++).toString(36);
}

/** Yerel tarih (UTC değil): reklam limitleri günlük sıfırlanır */
export function localDate(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const OPEN_MIN = 9 * 60;
export const CLOSE_MIN = 19 * 60;
/** 1 oyun saati = 30 gerçek saniye */
export const GAME_MIN_PER_SEC = 2;
/** Takvim: 1. gün = 1 Mart 2026; her oyun günü bir takvim günü */
const START = Date.UTC(2026, 2, 1);
export const dateOf = (day: number) => new Date(START + (day - 1) * 86_400_000);
export const yearOf = (day: number) => dateOf(day).getUTCFullYear();
export const monthOf = (day: number) => dateOf(day).getUTCMonth();
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const fmtDate = (day: number, withYear = false) => { const d = dateOf(day); return `${d.getUTCDate()} ${AYLAR[d.getUTCMonth()]}${withYear ? ' ' + d.getUTCFullYear() : ''}`; };
/** Alım satım mevsimi: baharda ve eylülde canlı, kışın durgun (müşteri akışı çarpanı) */
export const SEASON = [0.85, 0.9, 1.05, 1.1, 1.1, 1.05, 1, 0.95, 1.05, 1, 0.95, 0.95];
/** Alışta galerinin ödediği noter masrafı (satışta alıcı öder) */
export const NOTER = 3_500;

export const fmtTL = (n: number) => new Intl.NumberFormat('tr-TR').format(Math.round(n)) + ' TL';
export const fmtNum = (n: number) => new Intl.NumberFormat('tr-TR').format(Math.round(n));
export const fmtClock = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(Math.floor(min % 60)).padStart(2, '0')}`;

export function log(s: SaveFile, tx: Tx): void {
  s.ledger.push(tx);
  if (s.ledger.length > 200) s.ledger.splice(0, s.ledger.length - 200);
}

/* Ödüllü reklam hakları: yalnızca güçlendirir, hiçbir eylemi kilitlemez */
export const AD_CAPS: Record<string, number> = { x2Sale: 3, ekspertiz: 3, tamirBitir: 3, avukat: 1, ilanYenile: 2, musteriCagir: 2, gunSonu: 1 };
export function adLeft(s: SaveFile, placement: string, today = localDate()): number {
  if (s.ads.date !== today) return AD_CAPS[placement] ?? 0;
  return Math.max(0, (AD_CAPS[placement] ?? 0) - (s.ads.counts[placement] ?? 0));
}
/** Hakkı düşer; hak yoksa false */
export function spendAd(s: SaveFile, placement: string, today = localDate()): boolean {
  if (adLeft(s, placement, today) <= 0) return false;
  if (s.ads.date !== today) s.ads = { date: today, counts: {}, chests: [] };
  s.ads.counts[placement] = (s.ads.counts[placement] ?? 0) + 1;
  return true;
}

export const needXp = (level: number) => Math.round(100 * level ** 1.5);
export function gainXp(s: SaveFile, xp: number): GameEvent[] {
  s.player.xp += Math.round(xp);
  const ev: GameEvent[] = [];
  while (s.player.xp >= needXp(s.player.level)) {
    s.player.xp -= needXp(s.player.level);
    s.player.level++;
    ev.push({ kind: 'ok', text: `Seviye ${s.player.level}!` });
  }
  return ev;
}
