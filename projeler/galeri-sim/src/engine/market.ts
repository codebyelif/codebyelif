import { BUYER_PERSONAS, MODELS, NAMES, PART_COUNT, PERSONAS, SELLER_PERSONAS, TAVAN, colorPrice, colorPull, modelById } from './catalog';
import { yearOf, between, clamp, int, newId, pick, rand, round1000, weighted } from './core';
import { marketFactor } from './news';
import type { Car, CarStatus, Npc, PartState, Persona, SaveFile, TL } from './types';

/** architecture.md "Araç değeri" */
export const carAge = (s: SaveFile, c: Car) => Math.max(0, yearOf(s.player.day) - c.year);
/** Yılda ortalama km. 17 bin normal sayılır. */
export const KM_NORM = 17_000;
export const kmPerYear = (s: SaveFile, c: Car) => Math.round(c.km / Math.max(carAge(s, c), 0.5));
/** Yaş ve kilometreyle aşınmış model fiyatı: tamir ücretleri de buna göre.
    Km hem toplamda hem yıllık ortalamaya göre bakılır: yılda 35 bin yapan araç ucuzlar, az kullanılmış biraz primlidir. */
export function wornBase(s: SaveFile, c: Car): TL {
  const m = modelById(c.modelId), age = carAge(s, c);
  const ageF = m.segment === 'CLASSIC' ? Math.max(0.95 ** age, 0.3) : 0.95 ** age;
  const totalF = clamp(1 - c.km / 700_000, 0.45, 1);
  const normF = m.segment === 'CLASSIC' ? 1 : clamp(1 - 0.1 * (kmPerYear(s, c) / KM_NORM - 1), 0.8, 1.05);
  return m.base * ageF * totalF * normF;
}
/** Belgelerden gelen çarpan: otomatik vites primi, renk, ruhsattaki sahip sayısı, servis bakımı */
export function docFactor(c: Car): number {
  const m = modelById(c.modelId);
  const gear = c.gear === 'Otomatik' && m.segment !== 'CLASSIC' ? 1.06 : 1;
  const owners = c.owners <= 1 ? 1.03 : c.owners === 2 ? 1 : c.owners === 3 ? 0.98 : 0.96;
  return gear * colorPrice(m.segment, c.color) * owners * (c.service ? 1.03 : 1);
}
/** Parça cezası. Tavan değişeni takla demektir: piyasada en ağır kusur. */
const PEN: Record<PartState, number> = { o: 0, b: 0.02, d: 0.04, h: 0.08 };
const TAVAN_PEN: Record<PartState, number> = { o: 0, b: 0.06, d: 0.15, h: 0.12 };
const partPenalty = (parts: PartState[]) => parts.reduce((a, p, i) => a + (i === TAVAN ? TAVAN_PEN[p] : PEN[p]), 0);
/** Satış hızı: aranan model, renk ve otomatik vites çabuk gider; 10 günden uzun vitrinde kalan ilan bayatlar */
export function appeal(s: SaveFile, c: Car): number {
  const m = modelById(c.modelId);
  const stale = c.status === 'vitrin' && c.listedDay !== undefined && s.player.day - c.listedDay > 10 ? 0.85 : 1;
  return (m.pop * colorPull(m.segment, c.color) * (c.gear === 'Otomatik' ? 1.1 : 1) * stale) / 1.1;
}
function valueOf(s: SaveFile, c: Car, parts: PartState[], mech: number, tramer: TL): TL {
  const m = modelById(c.modelId);
  const pen = partPenalty(parts);
  const cond = Math.max(0.2, 0.5 + (0.5 * mech) / 100 - pen - Math.min((tramer / m.base) * 0.5, 0.25));
  return round1000(wornBase(s, c) * docFactor(c) * cond * s.market.fx * s.market.demand[m.segment] * marketFactor(s, m.segment, c.fuel));
}
/** Gerçek değer: alıcılar kendi ekspertizini yaptırır, buna göre öder */
export const carValue = (s: SaveFile, c: Car): TL => valueOf(s, c, c.parts, c.mech, c.tramer);
/** Satıcının beyanına göre değer: ilan fiyatı buna göre konur */
export const claimedValue = (s: SaveFile, c: Car): TL => valueOf(s, c, c.declared, c.mechClaim, c.tramerClaim);
/** Oyuncunun bildiği: ekspertiz yapıldıysa gerçek, yoksa beyan */
export const shownParts = (c: Car) => (c.inspected ? c.parts : c.declared);
export const shownMech = (c: Car) => (c.inspected ? c.mech : c.mechClaim);
export const shownTramer = (c: Car) => (c.inspected ? c.tramer : c.tramerClaim);
export const shownValue = (s: SaveFile, c: Car) => (c.inspected ? carValue(s, c) : claimedValue(s, c));
/** Beyan ile gerçek arasında fark var mı */
export const hasSurprise = (c: Car) => c.mech !== c.mechClaim || c.tramer !== c.tramerClaim || c.parts.some((p, i) => p !== c.declared[i]);
/** Oyuncuya gösterilen piyasa aralığı (±%12) */
export const valueRange = (s: SaveFile, c: Car): [TL, TL] => { const v = shownValue(s, c); return [round1000(v * 0.88), round1000(v * 1.12)]; };

const PLATE_LETTERS = 'ABCDEFGHJKLMNPRSTUVYZ';
export function makeCar(s: SaveFile, status: CarStatus): Car {
  const m = weighted(s, MODELS.map((x) => [x, x.weight] as [typeof x, number]));
  const year = int(s, m.years[0], m.years[1]);
  const age = Math.max(0, yearOf(s.player.day) - year);
  // %10 ihtimalle ticari ya da filo aracı: yılda 30–45 bin km
  const perYear = m.segment !== 'CLASSIC' && rand(s) < 0.1 ? between(s, 30_000, 45_000) : between(s, 9000, 22000);
  const km = m.segment === 'CLASSIC' ? int(s, 120, 350) * 1000 : Math.round((age * perYear + between(s, 0, 5000)) / 100) * 100;
  const pb = Math.min(0.04 + age * 0.008, 0.2), pd = 0.015 + age * 0.003, ph = 0.012;
  const parts: PartState[] = Array.from({ length: PART_COUNT }, () => weighted<PartState>(s, [['b', pb], ['d', pd], ['h', ph], ['o', 1 - pb - pd - ph]]));
  const letters = Array.from({ length: int(s, 1, 3) }, () => pick(s, PLATE_LETTERS.split(''))).join('');
  const autoP = m.segment === 'CLASSIC' ? 0 : clamp(0.2 + (year - 2005) * 0.035, 0.1, 0.85);
  const mech = Math.round(clamp(between(s, 60, 98) - age * 0.9, 30, 100));
  const tramer = rand(s) < 0.35 ? round1000((between(s, 5000, 60000) * m.base) / 2_000_000) : 0;
  return {
    id: newId(s, 'c'), modelId: m.id, year, km, color: int(s, 0, 9), status,
    fuel: weighted(s, m.fuels), gear: rand(s) < autoP ? 'Otomatik' : 'Manuel',
    plate: `${String(int(s, 1, 81)).padStart(2, '0')} ${letters} ${int(s, letters.length === 3 ? 10 : 100, letters.length === 3 ? 99 : 9999)}`,
    parts, mech, tramer, declared: [...parts], mechClaim: mech, tramerClaim: tramer, inspected: false,
    owners: clamp(int(s, 1, 1 + Math.round(age / 3)), 1, 6), service: rand(s) < clamp(0.85 - age * 0.06, 0.1, 0.85),
    boughtFor: 0, spent: 0, ask: 0, seed: int(s, 1, 1e9)
  };
}

export function makeNpc(s: SaveFile, role: 'seller' | 'buyer', forced?: Persona): Npc {
  const persona = forced ?? weighted(s, (role === 'seller' ? SELLER_PERSONAS : BUYER_PERSONAS).map((p) => [p, PERSONAS[p].weight] as [Persona, number]));
  const npc = { id: newId(s, 'n'), name: pick(s, NAMES), persona };
  s.npcs[npc.id] = npc;
  return npc;
}

export const LISTINGS_PER_DAY = 6;
/** Gün başı: eski ilanlar kalkar, 6 yeni ilan düşer */
export function refreshListings(s: SaveFile): void {
  for (const l of s.listings) { delete s.cars[l.carId]; delete s.npcs[l.sellerId]; }
  s.listings = [];
  for (let i = 0; i < LISTINGS_PER_DAY; i++) {
    const car = makeCar(s, 'ilan');
    s.cars[car.id] = car;
    const seller = makeNpc(s, 'seller');
    hideIssues(s, car, seller.persona);
    const [lo, hi] = PERSONAS[seller.persona].sellAnchor;
    s.listings.push({ carId: car.id, sellerId: seller.id, price: round1000(claimedValue(s, car) * between(s, lo, hi)) });
  }
}

/** Gizli kusurlar ilan oluşurken zarla belirlenir; ekspertiz yeni zar atmaz, sadece gösterir.
    Dolandırıcı her zaman gizler; acemi %20 ihtimalle kusurdan habersizdir. */
function hideIssues(s: SaveFile, c: Car, persona: Persona): void {
  const clean = c.parts.map((p, i) => (p === 'o' ? i : -1)).filter((i) => i >= 0);
  const m = modelById(c.modelId);
  if (persona === 'dolandirici') {
    for (let n = int(s, 1, 3); n > 0 && clean.length; n--) {
      const i = clean.splice(Math.floor(rand(s) * clean.length), 1)[0];
      c.parts[i] = rand(s) < 0.5 ? 'd' : 'h';
    }
    c.mech = Math.max(25, c.mech - int(s, 15, 30));
    if (rand(s) < 0.5) c.tramer += round1000((between(s, 20000, 90000) * m.base) / 2_000_000);
  } else if (persona === 'acemi' && rand(s) < 0.2 && clean.length) {
    c.parts[pick(s, clean)] = 'b';
    c.mech = Math.max(25, c.mech - int(s, 5, 12));
  }
}

/** Günlük ±%2 rastgele yürüyüş */
export function walkMarket(s: SaveFile): void {
  for (const k of Object.keys(s.market.demand) as (keyof typeof s.market.demand)[]) {
    s.market.demand[k] = Math.round(clamp(s.market.demand[k] * between(s, 0.98, 1.02), 0.8, 1.25) * 1000) / 1000;
  }
}
