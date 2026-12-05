import type { Body, Fuel, Persona, Segment, TL } from './types';

/** Uydurma markalar ve modeller. Gerçek marka, model adı ya da logo yok. */
export interface CarModel {
  id: string; brand: string; name: string; body: Body; segment: Segment;
  base: TL; years: [number, number]; fuels: [Fuel, number][]; weight: number;
  /** Piyasada ne kadar aranır: yüksekse çabuk satılır */
  pop: number;
}

export const MODELS: CarModel[] = [
  { id: 'vela-sedan', brand: 'Vela', name: 'Sedan 1.6', body: 'sedan', segment: 'C', base: 2_000_000, years: [2008, 2024], fuels: [['Benzin', 5], ['Dizel', 4], ['LPG', 2]], weight: 6, pop: 1.25 },
  { id: 'orsa-hatch', brand: 'Orsa', name: 'Hatch 1.4', body: 'hatch', segment: 'B', base: 1_500_000, years: [2010, 2025], fuels: [['Benzin', 6], ['Dizel', 3]], weight: 6, pop: 1.15 },
  { id: 'pelin-city', brand: 'Pelin', name: 'City 1.2', body: 'hatch', segment: 'A', base: 1_100_000, years: [2012, 2025], fuels: [['Benzin', 7], ['LPG', 2]], weight: 5, pop: 1.1 },
  { id: 'alka-terra', brand: 'Alka', name: 'Terra 1.5', body: 'suv', segment: 'SUV', base: 2_600_000, years: [2014, 2025], fuels: [['Benzin', 4], ['Dizel', 4], ['Hibrit', 2]], weight: 4, pop: 1.15 },
  { id: 'ferro-yuk', brand: 'Ferro', name: 'Yük 2.2D', body: 'pickup', segment: 'PICKUP', base: 2_300_000, years: [2008, 2024], fuels: [['Dizel', 1]], weight: 3, pop: 0.8 },
  { id: 'zefra-aile', brand: 'Zefra', name: 'Aile 1.6', body: 'sedan', segment: 'D', base: 2_800_000, years: [2010, 2025], fuels: [['Benzin', 4], ['Dizel', 5], ['Hibrit', 1]], weight: 3, pop: 0.9 },
  { id: 'lumo-gt', brand: 'Lumo', name: 'GT 2.0', body: 'sport', segment: 'SPORT', base: 4_500_000, years: [2012, 2024], fuels: [['Benzin', 1]], weight: 1, pop: 0.6 },
  { id: 'dorin-klasik', brand: 'Dorin', name: '1.3 Klasik', body: 'classic', segment: 'CLASSIC', base: 1_600_000, years: [1978, 1995], fuels: [['Benzin', 3], ['LPG', 2]], weight: 2, pop: 0.7 }
];
export const modelById = (id: string): CarModel => MODELS.find((m) => m.id === id) ?? MODELS[0];
export const carTitle = (modelId: string) => { const m = modelById(modelId); return `${m.brand} ${m.name}`; };

export const SEGMENTS: Segment[] = ['A', 'B', 'C', 'D', 'SUV', 'PICKUP', 'SPORT', 'CLASSIC'];

/** Satıcı/alıcı kişilikleri: architecture.md tablosu */
export const PERSONAS: Record<Persona, {
  label: string; sellAnchor: [number, number]; sellLimit: number; buyOpen: number; buyMax: number; patience: number; mood: number; weight: number;
}> = {
  acemi:      { label: 'acemi',      sellAnchor: [0.85, 1.0],  sellLimit: 0.8,  buyOpen: 0.88, buyMax: 1.04, patience: 5, mood: 70, weight: 35 },
  pazarlikci: { label: 'pazarlıkçı', sellAnchor: [1.1, 1.25],  sellLimit: 0.92, buyOpen: 0.8,  buyMax: 0.97, patience: 6, mood: 55, weight: 45 },
  zengin:     { label: 'zengin',     sellAnchor: [1.0, 1.1],   sellLimit: 0.97, buyOpen: 0.95, buyMax: 1.12, patience: 3, mood: 60, weight: 20 },
  /** Yalnızca satıcı: kusur gizler, fiyatı beyana göre ister */
  dolandirici: { label: 'tatlı dilli', sellAnchor: [1.05, 1.15], sellLimit: 0.95, buyOpen: 0.85, buyMax: 1.0, patience: 4, mood: 65, weight: 15 }
};
export const SELLER_PERSONAS: Persona[] = ['acemi', 'pazarlikci', 'zengin', 'dolandirici'];
export const BUYER_PERSONAS: Persona[] = ['acemi', 'pazarlikci', 'zengin'];
/** Ekspertiz parça adları, design/car.js PARTS sırasıyla aynı */
export const PART_NAMES = ['Ön tampon', 'Kaput', 'Tavan', 'Bagaj', 'Arka tampon', 'Sol ön çamurluk', 'Sol ön kapı', 'Sol arka kapı', 'Sol arka çamurluk', 'Sağ ön çamurluk', 'Sağ ön kapı', 'Sağ arka kapı', 'Sağ arka çamurluk'];

export const NAMES = ['Kemal Usta', 'Ayşe Hanım', 'Mehmet Bey', 'Zeynep', 'Hasan Abi', 'Elif', 'Murat', 'Gülsüm Teyze', 'Burak', 'Selin', 'Oğuz', 'Fatma Hanım', 'Cem', 'Derya', 'Tarık Bey', 'Nihan'];
export const COLOR_NAMES = ['Beyaz', 'Gümüş', 'Siyah', 'Kırmızı', 'Lacivert', 'Füme', 'Bej', 'Yeşil', 'Sarı', 'Turuncu'];
export const PART_COUNT = 13;
export const TAVAN = 2, KAPUT = 1;
/** Renk: fiyat çarpanı ve satış hızı. Beyaz, gümüş, siyah her zaman aranır; sarı, turuncu, yeşil zor gider (spor araçta tersi). */
export const COLOR_PRICE = [1.02, 1.01, 1, 0.98, 0.99, 1, 0.97, 0.95, 0.93, 0.93];
export const COLOR_PULL = [1.15, 1.1, 1.1, 0.95, 1, 1.05, 0.9, 0.8, 0.75, 0.75];
const BRIGHT = [3, 8, 9];
export const colorPrice = (seg: Segment, color: number) => (seg === 'SPORT' && BRIGHT.includes(color) ? 1.03 : COLOR_PRICE[color] ?? 1);
export const colorPull = (seg: Segment, color: number) => (seg === 'SPORT' && BRIGHT.includes(color) ? 1.15 : COLOR_PULL[color] ?? 1);
