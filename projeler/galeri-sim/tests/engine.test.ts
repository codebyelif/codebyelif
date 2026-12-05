import { describe, expect, it } from 'vitest';
import { CLOSE_MIN, NOTER, OPEN_MIN, addMoney, fmtDate, localDate, yearOf } from '../src/engine/core';
import { acceptCounter, adLeft, callCustomer, canCallCustomer, claimX2Sale, closeDealSheet, counterOffer, endDay, listCar, newGame, offer, owned, showroom, startBuy, startSell, suggestedAsk, tick } from '../src/engine/game';
import { appeal, carValue, claimedValue, hasSurprise, shownValue } from '../src/engine/market';
import { BUYER_PERSONAS } from '../src/engine/catalog';
import { migrate } from '../src/engine/migrate';
import { NEWS, marketFactor } from '../src/engine/news';
import { CHESTS, adsToday, buyUpgrade, claimChest, claimDayBonus, claimQuest, nextCost, questProgress } from '../src/engine/progress';
import { FINE_X, choosePaper, resolveAudit, riskAdd, weekEnd } from '../src/engine/tax';
import { finishRepairs, inRepair, inspect, inspectCost, repairOptions, startRepair } from '../src/engine/workshop';
import type { SaveFile } from '../src/engine/types';
import { exportSave, fnv1a, importSave, parseSlot } from '../src/services/save';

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
    expect(parseSlot(good)?.file.v).toBe(4);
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
  it('v1 kaydı güncel sürüme taşınır', () => {
    const s = newGame(2, 0) as any;
    for (const c of Object.values(s.cars) as any[]) { delete c.declared; delete c.mechClaim; delete c.tramerClaim; delete c.inspected; }
    delete s.repairs; delete s.tax; delete s.audit; s.v = 1; s.upgrades = { park: 3 };
    const m = migrate(JSON.parse(JSON.stringify(s)))!;
    expect(m.v).toBe(4);
    expect(m.upgrades).toEqual({ park: 3, lift: 1, acc: 0, sign: 0 });
    expect(m.quests.length).toBe(3);
    expect(m.tutorial).toBeNull();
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
    expect(c.spent).toBe(NOTER + opts[2].cost);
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
    expect(s.audit).toEqual({ fine: 300_000, evaded: 100_000 });
    expect(s.player.rep).toBe(rep - 10);
    expect(s.tax.risk).toBe(0);
    resolveAudit(s, true, 'gün');
    expect(s.player.money).toBe(money - 250_000); // vergi 100.000 + cezanın yarısı 150.000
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

describe('M3a-1: gerçek piyasa', () => {
  const base = () => { const s = newGame(21, 0); const c = s.cars[s.listings[0].carId]; c.modelId = 'vela-sedan'; c.year = 2020; c.km = 100_000; c.gear = 'Manuel'; c.color = 0; c.owners = 2; c.service = false; c.parts = c.parts.map(() => 'o'); c.mech = 90; c.tramer = 0; return { s, c }; };
  it('yılda çok km yapan, manuel, çok sahipli, servissiz araç daha ucuz', () => {
    const { s, c } = base(), v = carValue(s, c);
    expect(carValue(s, { ...c, km: 220_000 })).toBeLessThan(v * 0.85); // yılda 37 bin
    expect(carValue(s, { ...c, gear: 'Otomatik' })).toBeGreaterThan(v * 1.05);
    expect(carValue(s, { ...c, owners: 1 })).toBeGreaterThan(carValue(s, { ...c, owners: 5 }));
    expect(carValue(s, { ...c, service: true })).toBeGreaterThan(v);
    expect(carValue(s, { ...c, color: 8 })).toBeLessThan(v); // sarı aile sedanı
  });
  it('tavan değişeni kapı değişeninden çok daha ağır', () => {
    const { s, c } = base(), v = carValue(s, c);
    const roof = [...c.parts]; roof[2] = 'd';
    const door = [...c.parts]; door[6] = 'd';
    expect(v - carValue(s, { ...c, parts: roof })).toBeGreaterThan(3 * (v - carValue(s, { ...c, parts: door })));
  });
  it('takvim 1 Mart 2026 başlar; yeni yılda araçlar yaşlanır ve ucuzlar', () => {
    expect(fmtDate(1, true)).toBe('1 Mart 2026');
    expect(yearOf(306)).toBe(2026);
    expect(yearOf(307)).toBe(2027);
    const { s, c } = base(), v = carValue(s, c);
    s.player.day = 307;
    expect(carValue(s, c)).toBeLessThan(v * 0.98); // yaş artar; yıllık km ortalaması düştüğü için kaybın bir kısmı geri gelir
  });
  it('sarı ve az aranan model yavaş satılır; uzun bekleyen ilan bayatlar', () => {
    const { s, c } = base();
    expect(appeal(s, { ...c, color: 8 })).toBeLessThan(appeal(s, c));
    expect(appeal(s, { ...c, modelId: 'lumo-gt', color: 0 })).toBeLessThan(appeal(s, c));
    const fresh = appeal(s, { ...c, status: 'vitrin', listedDay: 1 });
    s.player.day = 15;
    expect(appeal(s, { ...c, status: 'vitrin', listedDay: 1 })).toBeLessThan(fresh);
  });
  it('alışta noter masrafı ödenir; hafta sonunda kira ve faturalar düşer', () => {
    const s = newGame(22, 0);
    s.player.money = 50_000_000;
    const l = s.listings[0];
    startBuy(s, l.carId);
    const m = s.player.money, price = counterOffer(s.deal!);
    acceptCounter(s); closeDealSheet(s);
    expect(s.player.money).toBe(m - price - NOTER);
    for (let i = 0; i < 7; i++) { endDay(s); s.report = null; }
    expect(s.ledger.some((t) => t.type === 'gider' && t.amount < 0)).toBe(true);
  });
});

describe('M2b: haber, geliştirme, görev, sandık, gün sonu', () => {
  it('kayıt dosyası dışa ve içe aktarılır; bozuk ya da yabancı dosya reddedilir', () => {
    const s = newGame(9, 0); s.player.money = 1_234_000;
    const text = exportSave(s);
    expect(importSave(text)?.player.money).toBe(1_234_000);
    expect(importSave(text.replace('1234000', '9234000'))).toBeNull();
    expect(importSave('{"app":"baska"}')).toBeNull();
    expect(importSave('çöp')).toBeNull();
  });
  it('eski araçta da boya ve mekanik bakım ücretinden fazla değer katar', () => {
    const s = newGame(5, 0);
    const c = s.cars[s.listings[0].carId];
    c.year = 1998; c.km = 380_000; c.mech = 40; c.parts[2] = 'h';
    for (const o of repairOptions(s, c).filter((x) => x.kind !== 'degisim')) expect(o.gain).toBeGreaterThan(o.cost);
  });
  it('haber ilgili segment ve yakıtın değerini değiştirir', () => {
    const s = newGame(12, 0);
    const c = Object.values(s.cars).find((x) => x.fuel === 'Dizel') ?? Object.values(s.cars)[0];
    c.fuel = 'Dizel';
    const before = carValue(s, c);
    s.news = [{ id: 'akaryakit', day: 1, until: 3 }];
    expect(marketFactor(s, 'C', 'Dizel')).toBeCloseTo(0.92);
    expect(carValue(s, c)).toBeLessThan(before);
    s.player.day = 4; // süresi doldu
    expect(carValue(s, c)).toBe(before);
    expect(NEWS.length).toBeGreaterThanOrEqual(10);
  });
  it('geliştirme parayı düşer, seviyeyi artırır, son seviyede durur', () => {
    const s = newGame(13, 0);
    s.player.money = 10_000_000;
    const cost = nextCost(s, 'park')!;
    buyUpgrade(s, 'park');
    expect(s.upgrades.park).toBe(4);
    expect(s.player.money).toBe(10_000_000 - cost);
    for (let i = 0; i < 10; i++) buyUpgrade(s, 'park');
    expect(s.upgrades.park).toBe(8);
    expect(nextCost(s, 'park')).toBeNull();
    s.upgrades.acc = 2;
    expect(riskAdd(1_000_000, 2)).toBeCloseTo(riskAdd(1_000_000) * 0.5);
  });
  it('görev ilerlemesi sayaçtan gelir, ödül bir kez alınır', () => {
    const s = newGame(14, 0);
    const i = 0, q = s.quests[i];
    expect(claimQuest(s, i)).toEqual([]);
    const key = { sat: 'sales', al: 'bought', ekspertiz: 'inspected', tamir: 'repairs', kar: 'profit', fatura: 'faturali' }[q.kind] as 'sales';
    s.today[key] = q.target;
    expect(questProgress(s, q)).toBe(q.target);
    const m = s.player.money;
    claimQuest(s, i);
    expect(s.player.money).toBe(m + q.reward);
    expect(claimQuest(s, i)).toEqual([]);
  });
  it('sandık yeterli reklamdan sonra açılır, günde bir kez', () => {
    const s = newGame(15, 0);
    s.ads = { date: 'g', counts: { ekspertiz: 2 }, chests: [] };
    expect(claimChest(s, 0, 'g')).toEqual([]);
    s.ads.counts.x2Sale = 1;
    expect(adsToday(s, 'g')).toBe(CHESTS[0].at);
    const m = s.player.money;
    claimChest(s, 0, 'g');
    expect(s.player.money).toBe(m + CHESTS[0].money);
    expect(claimChest(s, 0, 'g')).toEqual([]);
  });
  it('gün sonu raporu günün sonuçlarını taşır, bonus reklamla bir kez', () => {
    const s = newGame(16, 0);
    s.today.sales = 2; s.today.profit = 200_000; s.today.costs = 20_000;
    endDay(s);
    expect(s.report).toMatchObject({ day: 1, sales: 2, profit: 200_000, bonus: 30_000 }); // %20 = 36.000, seviye 1 sınırı 30.000
    expect(s.today.sales).toBe(0);
    const m = s.player.money;
    claimDayBonus(s, 'g');
    expect(s.player.money).toBe(m + 30_000);
    expect(claimDayBonus(s, 'g')).toEqual([]);
  });
  it('müşteri çağırma vitrin boşken çalışmaz, doluyken hemen bir alıcı getirir', () => {
    const s = newGame(17, 0);
    expect(callCustomer(s, 'g')).toEqual([]);
    s.player.money = 50_000_000;
    const id = s.listings[0].carId;
    startBuy(s, id); acceptCounter(s); closeDealSheet(s);
    listCar(s, id, suggestedAsk(s, s.cars[id]));
    s.visitors = [];
    callCustomer(s, 'g');
    expect(s.visitors.length).toBe(1);
    expect(BUYER_PERSONAS).toContain(s.npcs[s.visitors[0].npcId].persona);
  });
});

type Paper = 'fatura' | 'faturasiz' | 'bazen';
/** Basit bir oyuncu: ekspertiz yaptırıp makul alır, önerilen fiyattan satar. Reklamla kazandığı her şey adBonus'a yazılır. */
function playDays(seed: number, days: number, watchAds: boolean, paper: Paper = 'fatura') {
  const s: SaveFile = newGame(seed, 0);
  const start = s.player.money;
  let adBonus = 0, sales = 0, audits = 0, adsSeen = 0;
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
    let called = 0;
    while (s.player.minute < CLOSE_MIN) {
      tick(s, 5, 0);
      if (watchAds && called < 2 && s.player.minute > 600 && canCallCustomer(s) && callCustomer(s, localDate()).length) called++;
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
    s.quests.forEach((_, i) => claimQuest(s, i));
    if (watchAds) CHESTS.forEach((_, i) => { const m = s.player.money; claimChest(s, i, localDate()); adBonus += s.player.money - m; });
    endDay(s);
    if (watchAds) { const m = s.player.money; claimDayBonus(s, localDate()); adBonus += s.player.money - m; }
    adsSeen += adsToday(s, localDate());
    s.ads = { date: 'x', counts: {}, chests: [] }; // sim: her gün reklam hakları yenilenir
    if (s.audit) {
      audits++;
      const lawyer = watchAds && adLeft(s, 'avukat') > 0;
      if (lawyer) adBonus += s.audit.fine - Math.round(s.audit.fine / 2000) * 1000;
      resolveAudit(s, lawyer);
    }
  }
  const stock = owned(s).reduce((a, c) => a + carValue(s, c), 0);
  // Açık borçlar düşülür: ödenecek vergi ve faturasızların beklenen cezası
  const worth = s.player.money + stock - s.tax.pending - Math.round(s.tax.evaded * FINE_X * Math.min(s.tax.risk, 0.6));
  return { worth, gain: worth - start, adBonus, sales, audits, adsPerDay: adsSeen / days, level: s.player.level, money: s.player.money };
}

describe('30 günlük denge simülasyonu', () => {
  const seeds = [11, 22, 33, 44, 55];
  const sum = (rs: ReturnType<typeof playDays>[], k: 'gain' | 'adBonus' | 'audits') => rs.reduce((a, r) => a + r[k], 0);
  const plain = seeds.map((x) => playDays(x, 30, false));
  const withAds = seeds.map((x) => playDays(x, 30, true));
  // Denetim zarı haftada bir atılır; şansı azaltmak için vergi karşılaştırması 12 oyunla
  const taxSeeds = [11, 22, 33, 44, 55, 66, 77, 88, 99, 111, 122, 133];
  const honest = taxSeeds.map((x) => playDays(x, 30, false));
  const evader = taxSeeds.map((x) => playDays(x, 30, false, 'faturasiz'));
  const sometimes = taxSeeds.map((x) => playDays(x, 30, false, 'bazen'));
  it('reklamsız da kârlı, ama patlamıyor', () => {
    for (const r of plain) {
      expect(Number.isSafeInteger(r.money)).toBe(true);
      expect(r.gain).toBeGreaterThan(0);
      expect(r.worth).toBeLessThan(750_000 * 20);
    }
  });
  it('reklam ödülleri cömert: her gün bütün reklamları izleyen oyuncu belirgin şekilde hızlı ilerler', () => {
    const gainPlain = sum(plain, 'gain'), gainAds = sum(withAds, 'gain'), bonus = sum(withAds, 'adBonus');
    const extra = (gainAds - gainPlain) / gainPlain;
    console.log('ort. 30 gün kazanç: reklamsız', Math.round(gainPlain / seeds.length), '· reklamlı', Math.round(gainAds / seeds.length), '· fark', extra.toFixed(2), '· doğrudan ödül payı', (bonus / gainPlain).toFixed(2), '· günlük reklam', (withAds.reduce((a, r) => a + r.adsPerDay, 0) / seeds.length).toFixed(1));
    expect(extra).toBeGreaterThan(0.25); // reklam gerçekten cazip
    // Kullanıcı kararı (2026-12-05): ödüller kısılmaz. Üst sınır yalnızca hatalı bir ödülün ekonomiyi patlatmasını yakalar.
    expect(extra).toBeLessThanOrEqual(3);
  });
  it('sürekli faturasız satmak zararlı', () => {
    const g = { fatura: sum(honest, 'gain'), hep: sum(evader, 'gain'), bazen: sum(sometimes, 'gain') };
    console.log('12 oyun toplam kazanç: faturalı', g.fatura, '· hep faturasız', g.hep, `(${sum(evader, 'audits')} denetim)`, '· 10 satışta bir', g.bazen, `(${sum(sometimes, 'audits')} denetim)`);
    expect(g.hep).toBeLessThan(g.fatura);
  });
  it('beklenen değer: haftada bir faturasız satış kârlı, her satış faturasız zararlı', () => {
    // Kaçan vergi V; yakalanma olasılığı p; ceza 3V. Beklenen net = V − p·3V
    const price = 1_500_000, one = Math.min(riskAdd(price), 0.6), ten = Math.min(riskAdd(price) * 10, 0.6);
    expect(1 - one * FINE_X).toBeGreaterThan(0.5);
    // haftada 4 faturasız satış bile zararlı
    expect(1 - Math.min(riskAdd(price) * 4, 0.6) * FINE_X).toBeLessThan(0);
    expect(1 - ten * FINE_X).toBeLessThan(0);
  });
});
