/** Tam sayı TL. Para üzerinde bit işlemi yok; değişim yalnızca addMoney ile. */
export type TL = number;
export type Body = 'sedan' | 'hatch' | 'suv' | 'pickup' | 'sport' | 'classic';
export type Segment = 'A' | 'B' | 'C' | 'D' | 'SUV' | 'PICKUP' | 'SPORT' | 'CLASSIC';
/** o orijinal, b boyalı, d değişen, h hasarlı */
export type PartState = 'o' | 'b' | 'd' | 'h';
export type Persona = 'acemi' | 'pazarlikci' | 'zengin' | 'dolandirici';
export type CarStatus = 'ilan' | 'stok' | 'vitrin' | 'satildi';
export type Fuel = 'Benzin' | 'Dizel' | 'LPG' | 'Hibrit';
export type Gear = 'Manuel' | 'Otomatik';

export interface Car {
  id: string; modelId: string; year: number; km: number; color: number; fuel: Fuel; gear: Gear; plate: string;
  /** Gerçek durum. Oyuncu bunu yalnızca ekspertizden sonra görür. */
  parts: PartState[]; mech: number; tramer: TL;
  /** Satıcının beyanı (dolandırıcı gizler; acemi bazen bilmez) */
  declared: PartState[]; mechClaim: number; tramerClaim: TL; inspected: boolean;
  /** Belgeli bilgiler: ruhsattaki sahip sayısı, servis kayıtları */
  owners: number; service: boolean;
  /** Vitrine konduğu gün */
  listedDay?: number;
  status: CarStatus; boughtFor: TL; spent: TL; ask: TL; seed: number; soldFor?: TL; soldDay?: number;
}
export type RepairKind = 'boya' | 'degisim' | 'mekanik';
export interface Repair { carId: string; kind: RepairKind; part: number; cost: TL; endsAt: number; total: number }
export interface Npc { id: string; name: string; persona: Persona }
export interface Listing { carId: string; sellerId: string; price: TL }
export interface Visitor { npcId: string; carId: string; leavesMin: number }
export interface Line { who: 'npc' | 'me'; text: string }
export interface Deal {
  side: 'buy' | 'sell'; carId: string; npcId: string;
  anchor: TL; limit: TL; patience: number; round: number; mood: number;
  log: Line[]; result: null | 'deal' | 'walk'; price?: TL;
  /** Satışta evrak: null seçilmedi */
  paper?: null | 'fatura' | 'faturasiz';
}
export interface Tx { day: number; type: 'alis' | 'satis' | 'reklam' | 'tamir' | 'ekspertiz' | 'vergi' | 'ceza' | 'gelistirme' | 'gorev' | 'noter' | 'gider'; amount: TL; carId?: string }
export type UpgradeKey = 'park' | 'lift' | 'acc' | 'sign';
export type QuestKind = 'sat' | 'al' | 'ekspertiz' | 'tamir' | 'kar' | 'fatura';
export interface Quest { kind: QuestKind; target: number; reward: TL; claimed: boolean }
/** Gün içi sayaçlar: görevler ve gün sonu raporu bunlardan beslenir */
export interface DayStats { sales: number; profit: TL; bought: number; inspected: number; repairs: number; faturali: number; costs: TL; startMoney: TL; startRep: number }
export interface News { id: string; day: number; until: number }
export interface Report { day: number; sales: number; profit: TL; costs: TL; money: TL; rep: number; bonus: TL; bonusClaimed: boolean; news: string | null; events: string[] }
export interface LastSale { carId: string; profit: TL; bonusClaimed: boolean }

export interface SaveFile {
  v: 4;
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
  /** park: vitrin yeri, lift: paralel tamir, acc: muhasebeci, sign: ışıklı tabela */
  upgrades: Record<UpgradeKey, number>;
  repairs: Repair[];
  /** pending: hafta sonu ödenecek vergi; evaded: faturasız satışlarla kaçan vergi; risk: haftalık denetim olasılığı */
  tax: { pending: TL; evaded: TL; risk: number };
  audit: null | { fine: TL; evaded: TL };
  ads: { date: string; counts: Record<string, number>; chests?: number[] };
  today: DayStats;
  quests: Quest[];
  news: News[];
  /** Biten günün raporu; oyuncu kapatana kadar gösterilir */
  report: Report | null;
  /** Eğitim adımı; null: bitti ya da atlandı */
  tutorial: number | null;
  lastSale: LastSale | null;
  meta: { createdAt: number; updatedAt: number };
}

/** Motorun dışarıya bildirdiği olaylar (bildirim balonu için) */
export interface GameEvent { kind: 'ok' | 'warn' | 'bad'; text: string }
