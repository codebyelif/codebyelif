import { PERSONAS, SEGMENTS, carTitle } from './catalog';
import { CLOSE_MIN, GAME_MIN_PER_SEC, NOTER, OPEN_MIN, SEASON, addMoney, monthOf, yearOf, adLeft, clamp, fmtTL, gainXp, localDate, log, rand, round1000, spendAd, weighted } from './core';
import { lines } from './lines';
import { appeal, carValue, hasSurprise, makeNpc, refreshListings, shownValue, walkMarket } from './market';
import { customerFactor, rollNews } from './news';
import { freshDay, makeReport, payFixedCosts, rollQuests } from './progress';
import { WEEK, choosePaper, weekEnd } from './tax';
import { finishRepairs, inRepair, revealOnPurchase } from './workshop';
import type { Car, Deal, GameEvent, Persona, SaveFile, Segment, TL } from './types';

/* Motor eylemleri: taslak (kopya) durumu değiştirir, olay listesi döndürür. UI'dan bağımsız. */

export function newGame(seed = Date.now() % 2147483647, now = Date.now()): SaveFile {
  const s: SaveFile = {
    v: 4, rng: seed, nextId: 1,
    player: { money: 750_000, rep: 30, xp: 0, level: 1, day: 1, minute: OPEN_MIN },
    cars: {}, npcs: {}, listings: [], visitors: [], nextCustomerMin: null, deal: null, ledger: [],
    market: { fx: 1, demand: Object.fromEntries(SEGMENTS.map((k) => [k, 1])) as Record<Segment, number> },
    upgrades: { park: 3, lift: 1, acc: 0, sign: 0 }, repairs: [], tax: { pending: 0, evaded: 0, risk: 0 }, audit: null, ads: { date: localDate(), counts: {}, chests: [] }, lastSale: null,
    today: null!, quests: [], news: [], report: null, tutorial: 0,
    meta: { createdAt: now, updatedAt: now }
  };
  s.today = freshDay(s);
  rollQuests(s);
  refreshListings(s);
  return s;
}

export const showroom = (s: SaveFile): Car[] => Object.values(s.cars).filter((c) => c.status === 'vitrin');
export const owned = (s: SaveFile): Car[] => Object.values(s.cars).filter((c) => c.status === 'stok' || c.status === 'vitrin');
export const suggestedAsk = (s: SaveFile, c: Car): TL => round1000(carValue(s, c) * 1.1);
export { needXp } from './core';
export const isOpen = (s: SaveFile) => s.player.minute < CLOSE_MIN;

/** Müşteri akışı (saatlik λ): architecture.md */
export function customerRate(s: SaveFile): number {
  const cars = showroom(s);
  if (!cars.length) return 0;
  const attract = cars.reduce((a, c) => a + clamp(carValue(s, c) / c.ask, 0.5, 1.5) ** 2 * appeal(s, c), 0) / cars.length;
  return 0.6 * (1 + s.player.rep / 100) * (Math.min(cars.length, 6) / 3) * attract * customerFactor(s) * SEASON[monthOf(s.player.day)] * (1 + 0.1 * s.upgrades.sign);
}
export function scheduleCustomer(s: SaveFile, fromMin: number): void {
  const rate = customerRate(s);
  const at = rate > 0 ? fromMin + (-Math.log(1 - rand(s)) / rate) * 60 : Infinity;
  s.nextCustomerMin = at < CLOSE_MIN ? Math.round(at) : null;
}

function spawnVisitor(s: SaveFile, at: number, ev: GameEvent[], persona?: Persona): boolean {
  const cars = showroom(s);
  if (!cars.length || s.visitors.length >= 2) return false;
  const car = weighted(s, cars.map((c) => [c, clamp(carValue(s, c) / c.ask, 0.5, 1.5) ** 2 * appeal(s, c)] as [Car, number]));
  const npc = makeNpc(s, 'buyer', persona);
  s.visitors.push({ npcId: npc.id, carId: car.id, leavesMin: at + 120 });
  ev.push({ kind: 'ok', text: `${npc.name} geldi, ${carTitle(car.modelId)} ile ilgileniyor.` });
  return true;
}
/** Reklam: bir alıcı hemen gelir (vitrin boşsa ya da 2 müşteri bekliyorsa olmaz) */
export const canCallCustomer = (s: SaveFile) => isOpen(s) && showroom(s).length > 0 && s.visitors.length < 2;
export function callCustomer(s: SaveFile, today = localDate()): GameEvent[] {
  if (!canCallCustomer(s) || !spendAd(s, 'musteriCagir', today)) return [];
  const ev: GameEvent[] = [];
  spawnVisitor(s, s.player.minute, ev);
  return ev;
}

/** Gerçek zaman ilerler: 1 sn = 2 oyun dakikası. Galeri 19:00'da kapanır, gün oyuncu isteyince biter. */
export function tick(s: SaveFile, realSec: number, now = Date.now()): GameEvent[] {
  const ev: GameEvent[] = s.repairs.length ? finishRepairs(s, now) : [];
  if (!isOpen(s)) return ev;
  const to = Math.min(CLOSE_MIN, s.player.minute + Math.min(realSec, 5) * GAME_MIN_PER_SEC);
  while (s.nextCustomerMin !== null && s.nextCustomerMin <= to) {
    const at = s.nextCustomerMin;
    spawnVisitor(s, at, ev);
    scheduleCustomer(s, at);
  }
  s.player.minute = to;
  s.visitors = s.visitors.filter((v) => {
    const talking = s.deal?.side === 'sell' && s.deal.npcId === v.npcId && !s.deal.result;
    if (v.leavesMin > to || talking) return true;
    ev.push({ kind: 'warn', text: `${s.npcs[v.npcId]?.name ?? 'Müşteri'} bekleyip gitti.` });
    delete s.npcs[v.npcId];
    return false;
  });
  if (!isOpen(s)) ev.push({ kind: 'warn', text: 'Saat 19:00, galeri kapandı. Hazır olunca günü bitir.' });
  return ev;
}

export function endDay(s: SaveFile): GameEvent[] {
  closeDealSheet(s);
  makeReport(s);
  s.player.day++;
  s.player.minute = OPEN_MIN;
  for (const v of s.visitors) delete s.npcs[v.npcId];
  s.visitors = [];
  walkMarket(s);
  const news = rollNews(s);
  refreshListings(s);
  scheduleCustomer(s, OPEN_MIN);
  const ev: GameEvent[] = (s.player.day - 1) % WEEK === 0 ? [...payFixedCosts(s), ...weekEnd(s)] : [];
  if (yearOf(s.player.day) !== yearOf(s.player.day - 1)) ev.push({ kind: 'warn', text: `Yeni yıl: ${yearOf(s.player.day)}. Bütün araçlar bir yaş büyüdü, piyasa değerleri düştü.` });
  if (s.report) { s.report.news = news.length ? s.news[s.news.length - 1].id : null; s.report.events = ev.map((e) => e.text); }
  s.today = freshDay(s);
  rollQuests(s);
  // Haber ve hafta sonu olayları gün raporunda gösterilir; bildirim yalnızca yeni günü söyler
  return [{ kind: 'ok', text: `${s.player.day}. gün başladı. ${s.listings.length} yeni ilan var.` }];
}

/* Vitrin */
export function listCar(s: SaveFile, carId: string, ask: TL): GameEvent[] {
  const c = s.cars[carId];
  if (!c || (c.status !== 'stok' && c.status !== 'vitrin')) return [];
  if (inRepair(s, carId)) return [{ kind: 'bad', text: 'Araç tamirde.' }];
  if (c.status === 'stok' && showroom(s).length >= s.upgrades.park) return [{ kind: 'bad', text: 'Park yeri dolu.' }];
  const next = Math.max(1000, round1000(ask));
  // Vitrine yeni konan ya da fiyatı düşen ilan tazelenir
  if (c.status === 'stok' || next < c.ask) c.listedDay = s.player.day;
  c.ask = next;
  c.status = 'vitrin';
  scheduleCustomer(s, s.player.minute);
  return [{ kind: 'ok', text: `${carTitle(c.modelId)} vitrinde: ${fmtTL(c.ask)}.` }];
}
export function unlistCar(s: SaveFile, carId: string): GameEvent[] {
  const c = s.cars[carId];
  if (!c || c.status !== 'vitrin') return [];
  c.status = 'stok';
  s.visitors = s.visitors.filter((v) => {
    const keep = v.carId !== carId || (s.deal?.npcId === v.npcId && !s.deal.result);
    if (!keep) delete s.npcs[v.npcId];
    return keep;
  });
  scheduleCustomer(s, s.player.minute);
  return [];
}

/* Pazarlık: karşı teklif = S + (A − S)(1 − n/P)^1.5 */
export function counterOffer(d: Deal): TL {
  const f = Math.max(0, 1 - d.round / d.patience) ** 1.5;
  return d.side === 'buy' ? round1000(d.limit + (d.anchor - d.limit) * f) : round1000(d.limit - (d.limit - d.anchor) * f);
}

export function startBuy(s: SaveFile, carId: string): GameEvent[] {
  const l = s.listings.find((x) => x.carId === carId);
  if (!l || s.deal) return [];
  const npc = s.npcs[l.sellerId], p = PERSONAS[npc.persona], car = s.cars[carId];
  // Satıcı oyuncunun bildiğine göre direnir: ekspertiz yoksa beyan değerini savunur
  const limit = round1000(Math.min(l.price, shownValue(s, car) * p.sellLimit));
  const caught = npc.persona === 'dolandirici' && car.inspected && hasSurprise(car);
  s.deal = { side: 'buy', carId, npcId: npc.id, anchor: l.price, limit, patience: p.patience, round: 0, mood: p.mood, log: [{ who: 'npc', text: caught ? lines.sellerCaught(l.price) : lines.sellerOpen(npc.persona, l.price) }], result: null };
  return [];
}

export function startSell(s: SaveFile, npcId: string): GameEvent[] {
  const v = s.visitors.find((x) => x.npcId === npcId);
  if (!v || s.deal) return [];
  const car = s.cars[v.carId], npc = s.npcs[npcId], p = PERSONAS[npc.persona];
  const max = round1000(carValue(s, car) * (0.95 + s.player.rep / 1000) * p.buyMax);
  const open = Math.min(car.ask, round1000(max * p.buyOpen));
  s.deal = { side: 'sell', carId: car.id, npcId, anchor: open, limit: Math.max(max, open), patience: p.patience, round: 0, mood: p.mood, log: [{ who: 'npc', text: lines.buyerOpen(npc.persona, open, carTitle(car.modelId)) }], result: null };
  return [];
}

export function offer(s: SaveFile, amount: TL): GameEvent[] {
  const d = s.deal;
  if (!d || d.result) return [];
  amount = round1000(amount);
  if (d.side === 'buy' && amount + NOTER > s.player.money) return [{ kind: 'bad', text: 'Kasada o kadar para yok (noter masrafı dahil).' }];
  d.log.push({ who: 'me', text: lines.me(d.side, amount) });
  const c = counterOffer(d);
  if (d.side === 'buy' ? amount >= c : amount <= c) return closeDeal(s, amount);
  const insult = d.side === 'buy' ? amount < d.limit * 0.8 : amount > d.limit * 1.25;
  d.mood = Math.max(0, d.mood - (insult ? 25 : 5));
  d.round++;
  if (d.mood <= 0 || d.round >= d.patience) {
    d.result = 'walk';
    d.log.push({ who: 'npc', text: lines.walk(d.side) });
    if (d.side === 'sell') s.visitors = s.visitors.filter((v) => v.npcId !== d.npcId);
    else s.listings = s.listings.filter((l) => l.carId !== d.carId);
    return [{ kind: 'warn', text: d.side === 'buy' ? 'Satıcı ilanı kaldırdı.' : 'Müşteri gitti.' }];
  }
  d.log.push({ who: 'npc', text: insult ? lines.insult(d.side, counterOffer(d)) : lines.counter(d.side, counterOffer(d), d.round) });
  return [];
}

export function acceptCounter(s: SaveFile): GameEvent[] {
  const d = s.deal;
  if (!d || d.result) return [];
  const c = counterOffer(d);
  if (d.side === 'buy' && c + NOTER > s.player.money) return [{ kind: 'bad', text: 'Kasada o kadar para yok (noter masrafı dahil).' }];
  d.log.push({ who: 'me', text: lines.meAccept() });
  return closeDeal(s, c);
}

function closeDeal(s: SaveFile, price: TL): GameEvent[] {
  const d = s.deal!, car = s.cars[d.carId], title = carTitle(car.modelId);
  d.result = 'deal';
  d.price = price;
  d.log.push({ who: 'npc', text: lines.deal(d.side) });
  if (d.side === 'buy') {
    addMoney(s, -price - NOTER);
    car.status = 'stok';
    car.boughtFor = price;
    car.spent += NOTER;
    s.today.costs += NOTER;
    s.listings = s.listings.filter((l) => l.carId !== car.id);
    log(s, { day: s.player.day, type: 'alis', amount: -price, carId: car.id });
    log(s, { day: s.player.day, type: 'noter', amount: -NOTER, carId: car.id });
    s.today.bought++;
    const ev: GameEvent[] = [{ kind: 'ok', text: `${title} alındı: ${fmtTL(price)}.` }, ...revealOnPurchase(s, car)];
    car.ask = suggestedAsk(s, car);
    return ev;
  }
  addMoney(s, price);
  car.status = 'satildi';
  car.soldFor = price;
  car.soldDay = s.player.day;
  const profit = price - car.boughtFor - car.spent;
  log(s, { day: s.player.day, type: 'satis', amount: price, carId: car.id });
  s.visitors = s.visitors.filter((v) => v.npcId !== d.npcId);
  s.lastSale = { carId: car.id, profit, bonusClaimed: false };
  s.today.sales++;
  s.today.profit += profit;
  s.player.rep = Math.min(100, s.player.rep + (profit >= 0 ? 2 : 1));
  const ev: GameEvent[] = [{ kind: profit >= 0 ? 'ok' : 'warn', text: `${title} satıldı. ${profit >= 0 ? 'Kâr' : 'Zarar'}: ${fmtTL(Math.abs(profit))}.` }];
  ev.push(...gainXp(s, Math.max(0, profit) / 1000 + 10));
  scheduleCustomer(s, s.player.minute);
  return ev;
}

/** Pazarlık penceresi kapanınca artık kullanılmayan satıcı/alıcı ve ilan aracı silinir */
export function closeDealSheet(s: SaveFile): GameEvent[] {
  const ev = s.deal?.side === 'sell' && s.deal.result === 'deal' && !s.deal.paper ? choosePaper(s, 'fatura') : [];
  const d = s.deal;
  s.deal = null;
  if (!d || !d.result) return ev;
  if (d.side === 'sell') delete s.npcs[d.npcId];
  else if (d.result === 'walk') { delete s.npcs[d.npcId]; delete s.cars[d.carId]; }
  else delete s.npcs[d.npcId];
  return ev;
}


export { AD_CAPS, adLeft } from './core';
/** Satış kârına +%30 (seviye başına en fazla 20.000 TL). Denge testi: reklamlar toplam kazancı en fazla %60 artırır. */
/** Reklam: satış kârına +%30 (seviye başına en fazla 20.000 TL) */
export const X2_RATE = 0.3;
export const x2Bonus = (s: SaveFile): TL => (s.lastSale && s.lastSale.profit > 0 ? Math.min(round1000(s.lastSale.profit * X2_RATE), 20_000 * s.player.level) : 0);
export const x2Title = `Satış kârına +%${X2_RATE * 100}`;
export function claimX2Sale(s: SaveFile, today = localDate()): GameEvent[] {
  const bonus = x2Bonus(s);
  if (!s.lastSale || s.lastSale.bonusClaimed || bonus <= 0 || adLeft(s, 'x2Sale', today) <= 0 || !spendAd(s, 'x2Sale', today)) return [];
  s.lastSale.bonusClaimed = true;
  addMoney(s, bonus);
  log(s, { day: s.player.day, type: 'reklam', amount: bonus, carId: s.lastSale.carId });
  return [{ kind: 'ok', text: `Reklam ödülü: +${fmtTL(bonus)}` }];
}
