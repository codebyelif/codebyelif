import { useEffect, useRef, useState } from 'preact/hooks';
import { carTitle } from '../../engine/catalog';
import { NOTER, fmtTL, round1000 } from '../../engine/core';
import { AD_CAPS, acceptCounter, adLeft, claimX2Sale, closeDealSheet, counterOffer, listCar, offer, showroom, x2Bonus, x2Title } from '../../engine/game';
import { auditChance, choosePaper, riskAdd, saleTax } from '../../engine/tax';
import { useStore } from '../../store';
import { AdButton, CarArt, Sheet, personaLabel } from '../components/bits';

/** S07 Pazarlık: alış (satıcıyla) ve satış (müşteriyle) */
export function Pazarlik() {
  const game = useStore((s) => s.game)!, act = useStore((s) => s.act), watchAd = useStore((s) => s.watchAd);
  const d = game.deal!, car = game.cars[d.carId], npc = game.npcs[d.npcId];
  const counter = counterOffer(d);
  const lo = round1000(d.side === 'buy' ? d.limit * 0.6 : d.anchor * 0.9);
  const hi = round1000(d.side === 'buy' ? d.anchor * 1.05 : d.limit * 1.4);
  const [mine, setMine] = useState(d.side === 'buy' ? round1000(counter * 0.9) : car?.ask ?? counter);
  const logRef = useRef<HTMLDivElement>(null);
  useEffect(() => { logRef.current?.lastElementChild?.scrollIntoView({ block: 'nearest' }); }, [d.log.length]);
  const close = () => act(closeDealSheet);
  const val = Math.min(hi, Math.max(lo, mine));
  const step = (k: number) => setMine(Math.min(hi, Math.max(lo, val + k * 1000)));
  const moodLow = d.mood < 30;
  const cantPay = d.side === 'buy' && counter + NOTER > game.player.money;
  const sale = game.lastSale, bonus = x2Bonus(game);
  if (!car || !npc) return null;

  return (
    <Sheet title="Pazarlık" onClose={close}>
      <div class="row between">
        <div><h2 class="modal__title">{d.side === 'buy' ? 'Alış pazarlığı' : 'Satış pazarlığı'}</h2><span class="muted">{npc.name} · {personaLabel(npc.persona)} · {carTitle(car.modelId)}</span></div>
        <button class="btn btn--ghost btn--sm" onClick={close}>{d.result ? 'Kapat' : 'Vazgeç'}</button>
      </div>
      <div class="deal-art"><CarArt car={car} /></div>
      <div class="talk" ref={logRef}>
        {d.log.slice(-6).map((l, i) => (
          <div key={d.log.length - 6 + i} class={`bubble ${l.who === 'me' ? 'bubble--me' : 'bubble--npc'}`}>
            <span class="bubble__who">{l.who === 'me' ? 'Sen' : npc.name}</span>{l.text}
          </div>
        ))}
      </div>

      {!d.result && (
        <div class="offer">
          <div class="stat">
            <span>Ruh hali</span>
            <div class={`mood${moodLow ? ' mood--low' : ''}`} role="meter" aria-label="Ruh hali" aria-valuenow={d.mood} aria-valuemin={0} aria-valuemax={100}>
              {Array.from({ length: 10 }, (_, i) => <span key={i} class={i < Math.ceil(d.mood / 10) ? 'on' : ''} />)}
            </div>
            <span class="num">{d.round}/{d.patience} tur</span>
          </div>
          <div class="row between"><span class="muted">{d.side === 'buy' ? 'Satıcının istediği' : 'Müşterinin teklifi'}</span><b class="num">{fmtTL(counter)}</b></div>
          <div class="row between"><span class="muted">{d.side === 'buy' ? 'Senin teklifin' : 'Senin fiyatın'}</span><span class="offer__value num">{fmtTL(val)}</span></div>
          <div class="row nowrap">
            <button class="btn btn--secondary btn--sm" onClick={() => step(-1)} aria-label="1.000 TL azalt">−</button>
            <input type="range" min={lo} max={hi} step={1000} value={val} onInput={(e) => setMine(+(e.currentTarget as HTMLInputElement).value)} aria-label={d.side === 'buy' ? 'Teklif tutarı' : 'Satış fiyatı'} />
            <button class="btn btn--secondary btn--sm" onClick={() => step(1)} aria-label="1.000 TL artır">+</button>
          </div>
          <div class="row">
            <button class="btn btn--primary" onClick={() => act((s) => offer(s, val))}>{d.side === 'buy' ? 'Teklif ver' : 'Bu fiyatı söyle'}</button>
            <button class="btn btn--secondary" disabled={cantPay} onClick={() => act(acceptCounter)}>{cantPay ? 'Para yetmiyor' : 'Kabul et'} · {fmtTL(counter)}</button>
          </div>
        </div>
      )}

      {d.result === 'deal' && d.side === 'buy' && (
        <div class="stack">
          <p style={{ margin: 0 }}>Araç garajında. Önerilen satış fiyatı <b class="num">{fmtTL(car.ask)}</b>.</p>
          <div class="row">
            <button class="btn btn--primary" disabled={showroom(game).length >= game.upgrades.park} onClick={() => act((s) => { const ev = listCar(s, car.id, car.ask); closeDealSheet(s); return ev; })}>
              {showroom(game).length >= game.upgrades.park ? 'Park yeri dolu' : 'Hemen vitrine koy'}
            </button>
            <button class="btn btn--ghost" onClick={close}>Garajda kalsın</button>
          </div>
        </div>
      )}

      {d.result === 'deal' && d.side === 'sell' && sale && (
        <div class="stack">
          <p class="row between" style={{ margin: 0 }}><span>Satış {fmtTL(d.price ?? 0)}</span><span class={`delta num ${sale.profit >= 0 ? 'delta--up' : 'delta--down'}`}>{sale.profit >= 0 ? 'Kâr +' : 'Zarar −'}{fmtTL(Math.abs(sale.profit))}</span></p>
          {!d.paper ? (
            <div class="card stack">
              <b>Satış evrakı</b>
              <div class="row">
                <button class="btn btn--primary" onClick={() => act((s) => choosePaper(s, 'fatura'))}>Faturalı · vergi {fmtTL(saleTax(sale.profit))}</button>
                <button class="btn btn--secondary" onClick={() => act((s) => choosePaper(s, 'faturasiz'))}>Faturasız · vergi yok</button>
              </div>
              <span class="muted small">
                Faturasız satış denetim riskini %{Math.round(auditChance(game) * 100)} → %{Math.round(Math.min(game.tax.risk + riskAdd(d.price ?? 0, game.upgrades.acc), 0.6) * 100)} yapar.
                Her satış noterden geçer, faturasız satış iz bırakır. Hafta sonu denetimde yakalanırsan kaçan verginin 3 katı ceza ve itibar −10. Seçmezsen faturalı kesilir.
              </span>
            </div>
          ) : <p class="muted" style={{ margin: 0 }}>{d.paper === 'fatura' ? `Fatura kesildi: ${fmtTL(saleTax(sale.profit))} vergi hafta sonunda ödenecek.` : 'Faturasız satıldı. Vergi yok, denetim riski arttı.'}</p>}
          {bonus > 0 && !sale.bonusClaimed && <AdButton title={x2Title} reward={`+${fmtTL(bonus)}`} left={adLeft(game, 'x2Sale')} cap={AD_CAPS.x2Sale} onClick={() => watchAd('x2Sale', (s) => claimX2Sale(s))} />}
          {sale.bonusClaimed && <p class="muted" style={{ margin: 0 }}>Bonus kasada.</p>}
        </div>
      )}

      {d.result === 'walk' && <p class="muted" style={{ margin: 0 }}>{d.side === 'buy' ? 'Satıcı küstü, ilan kalktı. Bir dahakine daha yumuşak başla.' : 'Müşteri gitti. Fiyatı çok yüksek tutmuş olabilirsin.'}</p>}
    </Sheet>
  );
}
