import { describe, expect, it } from 'vitest';
import { CLOSE_MIN, OPEN_MIN, addMoney, localDate } from '../src/engine/core';
import { acceptCounter, adLeft, claimX2Sale, closeDealSheet, counterOffer, endDay, listCar, newGame, offer, owned, showroom, startBuy, startSell, suggestedAsk, tick } from '../src/engine/game';
import { carValue, claimedValue, hasSurprise, shownValue } from '../src/engine/market';
import { migrate } from '../src/engine/migrate';
import { choosePaper, resolveAudit, weekEnd } from '../src/engine/tax';
import { finishRepairs, inRepair, inspect, inspectCost, repairOptions, startRepair } from '../src/engine/workshop';
import type { SaveFile } from '../src/engine/types';
import { fnv1a, parseSlot } from '../src/services/save';

describe('temel kurallar', () => {
  it('aynı tohum aynı oyunu üretir (yeniden yükleme hilesi yok)', () => {
    expect(JSON.stringify(newGame(42, 0))).toBe(JSON.stringify(newGame(42, 0)));
  });
  it('para güvenli tam sayı dışına çıkamaz', () => {
    const s = newGame(1, 0);
    expect(() => addMoney(s, Number.MAX_SAFE_INTEGER)).toThrow();
    addMoney(s, 0.4);
    expect(Number.isSafeInteger(s.player.money)).toBe(true);
  });
  it('kilometre ve hasar değeri düşürür', () => {
    const s = newGame(3, 0);
    const c = Object.values(s.cars)[0];
    const base = carValue(s, c);
    expect(carValue(s, { ...c, km: c.km + 100_000 })).toBeLessThan(base);
    expect(carValue(s, { ...c, parts: c.parts.map(() => 'd' as const) })).toBeLessThan(base);
  });
  it('karşı teklif her turda sınıra yaklaşır', () => {
    const s = newGame(5, 0);
    startBuy(s, s.listings[0].carId);
    const d = s.deal!;
    const seen = [counterOffer(d)];
    for (let i = 0; i < 3 && !d.result; i++) { offer(s, d.limit * 0.85); seen.push(counterOffer(d)); }
    for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeLessThanOrEqual(seen[i - 1]);
    expect(seen.at(-1)!).toBeGreaterThanOrEqual(d.limit);
  });
  it('saat 19:00\'da durur, gün oyuncu isteyince biter', () => {
    const s = newGame(7, 0);
    for (let i = 0; i < 400; i++) tick(s, 5);
    expect(s.player.minute).toBe(CLOSE_MIN);
    endDay(s);
    expect(s.player.day).toBe(2);
    expect(s.player.minute).toBe(OPEN_MIN);
  });
  it('kayıt sağlaması bozulan yuvayı reddeder', () => {
    const data = JSON.stringify(newGame(9, 0));
    const good = JSON.stringify({ seq: 1, sum: fnv1a(data), at: 0, data });
    expect(parseSlot(good)?.file.v).toBe(2);
    expect(parseSlot(good.replace('750000', '950000'))).toBeNull();
  });
});

/** İlk dolandırıcı ilanını bulana kadar tohum dener */
function withScammer(): [SaveFile, string] {
  for (let seed = 1; seed < 200; seed++) {
    const s = newGame(seed, 0);
    const l = s.listings.find((x) => s.npcs[x.sellerId].persona === 'dolandirici');
    if (l) return [s, l.carId];
  }
  throw new Error('dolandırıcı yok');
}

describe('M2a: ekspertiz, tamir, vergi', () => {
  it('v1 kaydı v2\'ye taşınır', () => {
    const s = newGame(2, 0) as any;
    for (const c of Object.values(s.cars) as any[]) { delete c.declared; delete c.mechClaim; delete c.tramerClaim; delete c.inspected; }
    delete s.repairs; delete s.tax; delete s.audit; s.v = 1; s.upgrades = { park: 3 };
    const m = migrate(JSON.parse(JSON.stringify(s)))!;
    expect(m.v).toBe(2);
    expect(m.upgrades.lift).toBe(1);
    expect(m.tax).toEqual({ pending: 0, evaded: 0, risk: 0 });
    expect(Object.values(m.cars).every((c) => Array.isArray(c.declared) && c.inspected === false)).toBe(true);
    expect(migrate({ v: 99 })).toBeNull();
  });
  it('dolandırıcı kusur saklar; ekspertiz gösterir ve fiyat düşer', () => {
    const [s, id] = withScammer();
    const c = s.cars[id], l = s.listings.find((x) => x.carId === id)!;
    expect(hasSurprise(c)).toBe(true);
    expect(claimedValue(s, c)).toBeGreaterThan(carValue(s, c));
    expect(shownValue(s, c)).toBe(claimedValue(s, c));
    const before = l.price, money = s.player.money, cost = inspectCost(s, c);
    const ev = inspect(s, id);
    expect(ev[0].kind).toBe('warn');
    expect(s.player.money).toBe(money - cost);
    expect(l.price).toBeLessThanOrEqual(before);
    expect(shownValue(s, c)).toBe(carValue(s, c));
    expect(inspect(s, id)).toEqual([]); // ikinci kez ücret alınmaz
  });
  it('ekspertizsiz alımda kusur garajda ortaya çıkar', () => {
    const [s, id] = withScammer();
    s.player.money = 50_000_000;
    startBuy(s, id);
    const ev = acceptCounter(s);
    expect(s.cars[id].inspected).toBe(true);
    expect(ev.some((e) => e.kind === 'bad')).toBe(true);
  });
  it('tamir para harcar, süre dolunca biter, tamirdeki araç vitrine çıkmaz', () => {
    const s = newGame(4, 0);
    s.player.money = 50_000_000;
    const id = s.listings[0].carId;
    startBuy(s, id); acceptCounter(s); closeDealSheet(s);
    const c = s.cars[id];
    c.parts[0] = 'h'; c.mech = 60;
    const opts = repairOptions(s, c);
    expect(opts.map((o) => o.kind)).toEqual(['boya', 'degisim', 'mekanik']);
    const m = s.player.money;
    startRepair(s, id, 'mekanik', -1, 1000);
    expect(s.player.money).toBe(m - opts[2].cost);
    expect(c.spent).toBe(opts[2].cost);
    expect(startRepair(s, id, 'boya', 0, 1000)).toEqual([]); // aynı araç ikinci iş almaz
    expect(listCar(s, id, 1_000_000)[0].kind).toBe('bad');
    finishRepairs(s, 1000 + 119_000);
    expect(inRepair(s, id)).toBeTruthy();
    finishRepairs(s, 1000 + 120_000);
    expect(inRepair(s, id)).toBeUndefined();
    expect(c.mech).toBe(95);
  });
  it('faturalı satış vergiyi hafta sonuna yazar; faturasız riski artırır; denetimde avukat yarıya indirir', () => {
    const s = newGame(6, 0);
    const sell = (paper: 'fatura' | 'faturasiz') => {
      const car = Object.values(s.cars)[0];
      s.deal = { side: 'sell', carId: car.id, npcId: 'x', anchor: 0, limit: 0, patience: 1, round: 0, mood: 50, log: [], result: 'deal', price: car.boughtFor + 500_000 };
      choosePaper(s, paper);
      s.deal = null;
    };
    sell('fatura');
    expect(s.tax.pending).toBe(100_000);
    sell('faturasiz');
    expect(s.tax.evaded).toBe(100_000);
    expect(s.tax.risk).toBeGreaterThan(0.04);
    const money = s.player.money, rep = s.player.rep;
    // olasılık en fazla %60: denetim çıkana kadar aynı haftayı tekrar dene
    for (let i = 0; i < 30 && !s.audit; i++) { s.tax.evaded = 100_000; s.tax.risk = 1; weekEnd(s); }
    expect(s.player.money).toBe(money - 100_000); // vergi bir kez ödenir
    expect(s.audit).toEqual({ fine: 200_000, evaded: 100_000 });
    expect(s.player.rep).toBe(rep - 10);
    expect(s.tax.risk).toBe(0);
    resolveAudit(s, true, 'gün');
    expect(s.player.money).toBe(money - 200_000);
    expect(s.audit).toBeNull();
  });
  it('seçilmeyen evrak faturalı sayılır', () => {
    const s = newGame(8, 0);
    const car = Object.values(s.cars)[0];
    s.deal = { side: 'sell', carId: car.id, npcId: 'x', anchor: 0, limit: 0, patience: 1, round: 0, mood: 50, log: [], result: 'deal', price: car.boughtFor + 100_000 };
    closeDealSheet(s);
    expect(s.tax.pending).toBe(20_000);
  });
});

type Paper = 'fatura' | 'faturasiz' | 'bazen';
/** Basit bir oyuncu: ekspertiz yaptırıp makul alır, önerilen fiyattan satar. Reklamla kazandığı her şey adBonus'a yazılır. */
function playDays(seed: number, days: number, watchAds: boolean, paper: Paper = 'fatura') {
  const s: SaveFile = newGame(seed, 0);
  const start = s.player.money;
  let adBonus = 0, sales = 0, audits = 0;
  for (let day = 0; day < days; day++) {
    for (const l of [...s.listings]) {
      if (owned(s).length >= 5) break;
      const car = s.cars[l.carId];
      if (!car || l.price > s.player.money || l.price > shownValue(s, car) * 1.1) continue;
      if (!car.inspected) {
        if (watchAds && adLeft(s, 'ekspertiz') > 0) { adBonus += inspectCost(s, car); inspect(s, car.id, true); }
        else inspect(s, car.id);
      }
      const value = carValue(s, car);
      startBuy(s, car.id);
      for (let r = 0; r < 3 && s.deal && !s.deal.result; r++) offer(s, Math.min(s.player.money, counterOffer(s.deal) * 0.94));
      if (s.deal && !s.deal.result && counterOffer(s.deal) <= value * 1.0) acceptCounter(s);
      closeDealSheet(s);
    }
    for (const c of owned(s)) if (c.status === 'stok' && showroom(s).length < s.upgrades.park) listCar(s, c.id, suggestedAsk(s, c));
    while (s.player.minute < CLOSE_MIN) {
      tick(s, 5, 0);
      for (const v of [...s.visitors]) {
        startSell(s, v.npcId);
        const d = s.deal!, car = s.cars[d.carId];
        for (let r = 0; r < 4 && !d.result; r++) {
          const c = counterOffer(d);
          if (c >= car.boughtFor * 1.04) acceptCounter(s);
          else offer(s, Math.max(c, car.ask * (0.97 - r * 0.03)));
        }
        if (d.result === 'deal') {
          sales++;
          choosePaper(s, paper === 'bazen' ? (sales % 10 === 0 ? 'faturasiz' : 'fatura') : paper);
          if (watchAds) { const before = s.player.money; claimX2Sale(s, localDate()); adBonus += s.player.money - before; }
          for (const c2 of owned(s)) if (c2.status === 'stok' && showroom(s).length < s.upgrades.park) listCar(s, c2.id, suggestedAsk(s, c2));
        }
        closeDealSheet(s);
      }
    }
    s.ads = { date: 'x', counts: {} }; // sim: her gün reklam hakları yenilenir
    endDay(s);
    if (s.audit) {
      audits++;
      const lawyer = watchAds && adLeft(s, 'avukat') > 0;
      if (lawyer) adBonus += s.audit.fine - Math.round(s.audit.fine / 2000) * 1000;
      resolveAudit(s, lawyer);
    }
  }
  const stock = owned(s).reduce((a, c) => a + carValue(s, c), 0);
  const worth = s.player.money + stock - s.tax.pending;
  return { worth, gain: worth - start, adBonus, sales, audits, level: s.player.level, money: s.player.money };
}

describe('30 günlük denge simülasyonu', () => {
  const seeds = [11, 22, 33, 44, 55];
  const sum = (rs: ReturnType<typeof playDays>[], k: 'gain' | 'adBonus' | 'audits') => rs.reduce((a, r) => a + r[k], 0);
  const plain = seeds.map((x) => playDays(x, 30, false));
  const withAds = seeds.map((x) => playDays(x, 30, true));
  const evader = seeds.map((x) => playDays(x, 30, false, 'faturasiz'));
  const sometimes = seeds.map((x) => playDays(x, 30, false, 'bazen'));
  it('reklamsız da kârlı, ama patlamıyor', () => {
    for (const r of plain) {
      expect(Number.isSafeInteger(r.money)).toBe(true);
      expect(r.gain).toBeGreaterThan(0);
      expect(r.worth).toBeLessThan(750_000 * 20);
    }
  });
  it('reklam ödülleri kazancın en fazla %60\'ı kadar katkı yapar', () => {
    const gainPlain = sum(plain, 'gain'), bonus = sum(withAds, 'adBonus');
    console.log('ort. 30 gün kazanç (reklamsız):', Math.round(gainPlain / seeds.length), 'satış:', plain.map((r) => r.sales).join(','), 'reklam bonusu ort.:', Math.round(bonus / seeds.length), 'oran:', (bonus / gainPlain).toFixed(2));
    expect(bonus / gainPlain).toBeLessThanOrEqual(0.6);
  });
  it('sürekli faturasız satmak zararlı, ara sıra yapmak kârlı', () => {
    const g = { fatura: sum(plain, 'gain'), hep: sum(evader, 'gain'), bazen: sum(sometimes, 'gain') };
    console.log('5 tohum toplam kazanç: faturalı', g.fatura, '· hep faturasız', g.hep, `(${sum(evader, 'audits')} denetim)`, '· bazen', g.bazen, `(${sum(sometimes, 'audits')} denetim)`);
    expect(g.hep).toBeLessThan(g.fatura);
    expect(g.bazen).toBeGreaterThan(g.fatura);
  });
});
