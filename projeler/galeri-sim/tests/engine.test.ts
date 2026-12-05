import { describe, expect, it } from 'vitest';
import { CLOSE_MIN, OPEN_MIN, addMoney, localDate } from '../src/engine/core';
import { acceptCounter, claimX2Sale, closeDealSheet, counterOffer, endDay, listCar, newGame, offer, owned, showroom, startBuy, startSell, suggestedAsk, tick } from '../src/engine/game';
import { carValue } from '../src/engine/market';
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
    expect(parseSlot(good)?.file.v).toBe(1);
    expect(parseSlot(good.replace('750000', '950000'))).toBeNull();
  });
});

/** Basit bir oyuncu: ucuz alır, önerilen fiyattan satar; müşteriyle makul pazarlık eder */
function playDays(seed: number, days: number, watchAds: boolean) {
  const s: SaveFile = newGame(seed, 0);
  const start = s.player.money;
  let adBonus = 0, sales = 0;
  for (let day = 0; day < days; day++) {
    for (const l of [...s.listings]) {
      if (owned(s).length >= 5) break;
      const car = s.cars[l.carId];
      if (!car || l.price > s.player.money) continue;
      const value = carValue(s, car);
      startBuy(s, car.id);
      for (let r = 0; r < 3 && s.deal && !s.deal.result; r++) offer(s, Math.min(s.player.money, counterOffer(s.deal) * 0.94));
      if (s.deal && !s.deal.result && counterOffer(s.deal) <= value * 1.0) acceptCounter(s);
      closeDealSheet(s);
    }
    for (const c of owned(s)) if (c.status === 'stok' && showroom(s).length < s.upgrades.park) listCar(s, c.id, suggestedAsk(s, c));
    while (s.player.minute < CLOSE_MIN) {
      tick(s, 5);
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
          if (watchAds) { const before = s.player.money; claimX2Sale(s, localDate()); adBonus += s.player.money - before; }
          for (const c2 of owned(s)) if (c2.status === 'stok' && showroom(s).length < s.upgrades.park) listCar(s, c2.id, suggestedAsk(s, c2));
        }
        closeDealSheet(s);
      }
    }
    s.ads = { date: 'x', counts: {} }; // sim: her gün reklam hakları yenilenir
    endDay(s);
  }
  const stock = owned(s).reduce((a, c) => a + carValue(s, c), 0);
  return { worth: s.player.money + stock, gain: s.player.money + stock - start, adBonus, sales, level: s.player.level, money: s.player.money };
}

describe('30 günlük denge simülasyonu', () => {
  const seeds = [11, 22, 33, 44, 55];
  const plain = seeds.map((x) => playDays(x, 30, false));
  const withAds = seeds.map((x) => playDays(x, 30, true));
  it('reklamsız da kârlı, ama patlamıyor', () => {
    for (const r of plain) {
      expect(Number.isSafeInteger(r.money)).toBe(true);
      expect(r.gain).toBeGreaterThan(0);
      expect(r.worth).toBeLessThan(750_000 * 20);
    }
  });
  it('reklam ödülleri kazancın en fazla %60\'ı kadar katkı yapar', () => {
    const gainPlain = plain.reduce((a, r) => a + r.gain, 0);
    const bonus = withAds.reduce((a, r) => a + r.adBonus, 0);
    console.log('ort. 30 gün kazanç (reklamsız):', Math.round(gainPlain / seeds.length), 'satış:', plain.map((r) => r.sales).join(','), 'reklam bonusu ort.:', Math.round(bonus / seeds.length), 'oran:', (bonus / gainPlain).toFixed(2));
    expect(bonus / gainPlain).toBeLessThanOrEqual(0.6);
  });
});
