import { fmtTL } from './core';
import type { Persona } from './types';

/** NPC konuşmaları. Hepsi özgün metin; M2'de İngilizce eklenecek. */
const P = fmtTL;
export const lines = {
  sellerOpen: (p: Persona, price: number) => ({
    acemi: `Rahmetli babamdan kaldı, çok bakımlıdır. ${P(price)} istiyorum ama konuşuruz.`,
    pazarlikci: `Bu temizlikte araba bulamazsın. ${P(price)}, son söz değil ama yakın.`,
    zengin: `Uğraşacak vaktim yok: ${P(price)}. Uyarsa alın.`,
    dolandirici: `Kazası yok, boyası yok, garajda yattı. ${P(price)}, sana özel.`
  })[p],
  /** Ekspertizde kusuru çıkmış dolandırıcı */
  sellerCaught: (price: number) => `Ekspertizci de abartıyor ama neyse. ${P(price)} olsun, uzatmayalım.`,
  buyerOpen: (p: Persona, price: number, title: string) => ({
    acemi: `${title} çok hoşuma gitti. ${P(price)} versem olur mu?`,
    pazarlikci: `Arabayı da gördüm, kusurlarını da. ${P(price)} veririm.`,
    zengin: `Beğendim. ${P(price)}, hemen alırım.`,
    dolandirici: `Güzel araba. ${P(price)} desem?`
  })[p],
  counter: (side: 'buy' | 'sell', price: number, round: number) =>
    side === 'buy'
      ? (round % 2 ? `Biraz daha yaklaş, ${P(price)} diyelim.` : `Olmaz abi, ${P(price)} altına inemem.`)
      : (round % 2 ? `${P(price)} veririm, daha fazlası olmaz.` : `Bütçemi zorluyorsun. ${P(price)} yapalım.`),
  insult: (side: 'buy' | 'sell', price: number) =>
    side === 'buy' ? `Bu paraya bisiklet bile alamazsın! Son sözüm ${P(price)}.` : `O paraya sıfırını alırım! En fazla ${P(price)}.`,
  walk: (side: 'buy' | 'sell') => (side === 'buy' ? 'Seninle anlaşamayacağız, kusura bakma.' : 'Ben en iyisi başka galeriye bakayım.'),
  deal: (side: 'buy' | 'sell') => (side === 'buy' ? 'Hayırlı olsun, anahtarlar senin.' : 'Anlaştık! Hayırlı olsun bana.'),
  me: (side: 'buy' | 'sell', price: number) => (side === 'buy' ? `${P(price)} veriyorum.` : `${P(price)} olur.`),
  meAccept: () => 'Tamam, kabul.'
};
