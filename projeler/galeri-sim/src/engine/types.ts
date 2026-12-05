/** Tam sayı TL. Para üzerinde bit işlemi yok; değişim yalnızca addMoney ile. */
export type TL = number;
export type Body = 'sedan' | 'hatch' | 'suv' | 'pickup' | 'sport' | 'classic';
export type Segment = 'A' | 'B' | 'C' | 'D' | 'SUV' | 'PICKUP' | 'SPORT' | 'CLASSIC';
/** o orijinal, b boyalı, d değişen, h hasarlı */
export type PartState = 'o' | 'b' | 'd' | 'h';
export type Persona = 'acemi' | 'pazarlikci' | 'zengin';
export type CarStatus = 'ilan' | 'stok' | 'vitrin' | 'satildi';
export type Fuel = 'Benzin' | 'Dizel' | 'LPG' | 'Hibrit';
export type Gear = 'Manuel' | 'Otomatik';

export interface Car {
  id: string; modelId: string; year: number; km: number; color: number; fuel: Fuel; gear: Gear; plate: string;
  parts: PartState[]; mech: number; tramer: TL; status: CarStatus;
  boughtFor: TL; spent: TL; ask: TL; seed: number; soldFor?: TL; soldDay?: number;
}
export interface Npc { id: string; name: string; persona: Persona }
export interface Listing { carId: string; sellerId: string; price: TL }
export interface Visitor { npcId: string; carId: string; leavesMin: number }
export interface Line { who: 'npc' | 'me'; text: string }
export interface Deal {
  side: 'buy' | 'sell'; carId: string; npcId: string;
  anchor: TL; limit: TL; patience: number; round: number; mood: number;
  log: Line[]; result: null | 'deal' | 'walk'; price?: TL;
}
export interface Tx { day: number; type: 'alis' | 'satis' | 'reklam'; amount: TL; carId?: string }
export interface LastSale { carId: string; profit: TL; bonusClaimed: boolean }

export interface SaveFile {
  v: 1;
  rng: number;
  nextId: number;
  player: { money: TL; rep: number; xp: number; level: number; day: number; minute: number };
  cars: Record<string, Car>;
  npcs: Record<string, Npc>;
  listings: Listing[];
  visitors: Visitor[];
  /** Oyun dakikası (gün içi); null: vitrin boş, müşteri gelmez */
  nextCustomerMin: number | null;
  deal: Deal | null;
  ledger: Tx[];
  market: { fx: number; demand: Record<Segment, number> };
  upgrades: { park: number };
  ads: { date: string; counts: Record<string, number> };
  lastSale: LastSale | null;
  meta: { createdAt: number; updatedAt: number };
}

/** Motorun dışarıya bildirdiği olaylar (bildirim balonu için) */
export interface GameEvent { kind: 'ok' | 'warn' | 'bad'; text: string }
