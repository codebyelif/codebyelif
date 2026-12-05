import { PART_NAMES, PERSONAS, carTitle } from './catalog';
import { addMoney, clamp, fmtTL, localDate, log, round1000, spendAd } from './core';
import { carValue, claimedValue, hasSurprise, wornBase } from './market';
import type { Car, GameEvent, RepairKind, SaveFile, TL } from './types';

/* Ekspertiz (S06) ve tamir (S09). architecture.md "Tamir" */

/** Ücret: beyan edilen değerin %0,3'ü, 1.500–8.000 TL */
export const inspectCost = (s: SaveFile, c: Car): TL => clamp(Math.round(claimedValue(s, c) * 0.003 / 500) * 500, 1500, 8000);

/** İlandaki aracı ekspertize götür. Kusur çıkarsa satıcı fiyatı gerçeğe çeker. */
export function inspect(s: SaveFile, carId: string, viaAd = false, today = localDate()): GameEvent[] {
  const c = s.cars[carId], listing = s.listings.find((l) => l.carId === carId);
  if (!c || c.inspected || !listing || s.deal) return [];
  if (viaAd) {
    if (!spendAd(s, 'ekspertiz', today)) return [];
  } else {
    const cost = inspectCost(s, c);
    if (cost > s.player.money) return [{ kind: 'bad', text: 'Ekspertiz için kasada para yok.' }];
    addMoney(s, -cost);
    log(s, { day: s.player.day, type: 'ekspertiz', amount: -cost, carId });
    s.today.costs += cost;
  }
  c.inspected = true;
  s.today.inspected++;
  if (!hasSurprise(c)) return [{ kind: 'ok', text: 'Ekspertiz temiz çıktı, satıcı doğru söylemiş.' }];
  const seller = s.npcs[listing.sellerId];
  listing.price = Math.min(listing.price, round1000(carValue(s, c) * PERSONAS[seller?.persona ?? 'acemi'].sellAnchor[1]));
  return [{ kind: 'warn', text: `Ekspertiz gizli kusur buldu: araç beyandan ${fmtTL(claimedValue(s, c) - carValue(s, c))} az eder.` }];
}

/** Alınan araç garajda zaten incelenir: ekspertizsiz alımın sürprizi burada çıkar */
export function revealOnPurchase(s: SaveFile, c: Car): GameEvent[] {
  if (c.inspected) return [];
  c.inspected = true;
  if (!hasSurprise(c)) return [];
  return [{ kind: 'bad', text: `Garajda fark ettin: satıcı kusur saklamış. Araç ${fmtTL(claimedValue(s, c) - carValue(s, c))} daha az eder.` }];
}

/** Beyan ile gerçek arasındaki farklar, ekrandaki liste için */
export function surprises(c: Car): string[] {
  const out = c.parts.flatMap((p, i) => (p !== c.declared[i] ? [`${PART_NAMES[i]}: ${p === 'b' ? 'boyalı' : p === 'd' ? 'değişen' : 'hasarlı'}`] : []));
  if (c.mech !== c.mechClaim) out.push(`Mekanik %${c.mech} (beyan %${c.mechClaim})`);
  if (c.tramer !== c.tramerClaim) out.push(`Tramer ${fmtTL(c.tramer)} (beyan ${fmtTL(c.tramerClaim)})`);
  return out;
}

export interface RepairOption { kind: RepairKind; part: number; label: string; cost: TL; secs: number; gain: TL }

function apply(c: Car, kind: RepairKind, part: number): void {
  if (kind === 'boya') c.parts[part] = 'b';
  else if (kind === 'degisim') c.parts[part] = 'o';
  else c.mech = Math.max(c.mech, 95);
}

/** Hasarlı parça: boya (ucuz, boyalı kalır) ya da orijinal parça (pahalı, temiz). Mekanik %95'e çıkar.
 *  Ücretler aracın yaşına ve kilometresine göre: eski araçta işçilik de ucuz. */
export function repairOptions(s: SaveFile, c: Car): RepairOption[] {
  const base = wornBase(s, c), now = carValue(s, c);
  const opts: Omit<RepairOption, 'gain'>[] = [];
  c.parts.forEach((p, i) => {
    if (p !== 'h') return;
    opts.push({ kind: 'boya', part: i, label: `${PART_NAMES[i]}: boya`, cost: round1000(base * 0.02), secs: 60 });
    opts.push({ kind: 'degisim', part: i, label: `${PART_NAMES[i]}: orijinal parça`, cost: round1000(base * 0.06), secs: 90 });
  });
  if (c.mech < 90) opts.push({ kind: 'mekanik', part: -1, label: `Mekanik bakım: %${c.mech} → %95`, cost: round1000((95 - c.mech) * base * 0.002), secs: 120 });
  return opts.map((o) => {
    const t = { ...c, parts: [...c.parts] };
    apply(t, o.kind, o.part);
    return { ...o, gain: carValue(s, t) - now };
  });
}

export const inRepair = (s: SaveFile, carId: string) => s.repairs.find((r) => r.carId === carId);

export function startRepair(s: SaveFile, carId: string, kind: RepairKind, part: number, now = Date.now()): GameEvent[] {
  const c = s.cars[carId];
  if (!c || c.status !== 'stok' || inRepair(s, carId)) return [];
  if (s.repairs.length >= s.upgrades.lift) return [{ kind: 'bad', text: 'Lift dolu. Önceki tamir bitsin.' }];
  const o = repairOptions(s, c).find((x) => x.kind === kind && x.part === part);
  if (!o) return [];
  if (o.cost > s.player.money) return [{ kind: 'bad', text: 'Tamir için kasada para yok.' }];
  addMoney(s, -o.cost);
  c.spent += o.cost;
  s.today.repairs++;
  s.today.costs += o.cost;
  log(s, { day: s.player.day, type: 'tamir', amount: -o.cost, carId });
  s.repairs.push({ carId, kind, part, cost: o.cost, endsAt: now + o.secs * 1000, total: o.secs * 1000 });
  return [{ kind: 'ok', text: `${o.label} başladı.` }];
}

/** Tamir süresi gerçek zamanla işler; oyun kapalıyken de biter */
export function finishRepairs(s: SaveFile, now = Date.now()): GameEvent[] {
  const ev: GameEvent[] = [];
  s.repairs = s.repairs.filter((r) => {
    if (r.endsAt > now) return true;
    const c = s.cars[r.carId];
    if (c) { apply(c, r.kind, r.part); ev.push({ kind: 'ok', text: `${carTitle(c.modelId)} tamirden çıktı.` }); }
    return false;
  });
  return ev;
}

/** Reklam: tamiri hemen bitir (reklamsız da biter, yalnızca bekleme kısalır) */
export function finishRepairNow(s: SaveFile, carId: string, now = Date.now(), today = localDate()): GameEvent[] {
  const r = inRepair(s, carId);
  if (!r || !spendAd(s, 'tamirBitir', today)) return [];
  r.endsAt = now;
  return finishRepairs(s, now);
}
