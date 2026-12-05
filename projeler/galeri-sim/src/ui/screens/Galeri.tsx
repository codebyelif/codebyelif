import { useEffect, useRef, useState } from 'preact/hooks';
import { carTitle } from '../../engine/catalog';
import { fmtClock, fmtTL } from '../../engine/core';
import { AD_CAPS, adLeft, claimX2Sale, endDay, isOpen, owned, showroom, startSell, x2Bonus } from '../../engine/game';
import { useStore } from '../../store';
import { AdButton, CarArt, personaLabel } from '../components/bits';

/** S03 Galeri: park yeri, müşteriler, son satış, gün sonu */
export function Galeri() {
  const game = useStore((s) => s.game)!, act = useStore((s) => s.act), open = useStore((s) => s.openDetail), setTab = useStore((s) => s.setTab), watchAd = useStore((s) => s.watchAd);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const cars = showroom(game), stock = owned(game).filter((c) => c.status === 'stok');
  const bays = Array.from({ length: game.upgrades.park }, (_, i) => cars[i]);
  const sale = game.lastSale, bonus = x2Bonus(game), left = adLeft(game, 'x2Sale');
  const openNow = isOpen(game);

  return (
    <>
      <section class="lot" aria-label="Park yeri">
        <Flags />
        <div class="board">OTO GALERİ<small>ALINIR · SATILIR · TAKAS</small></div>
        <div class="bays">
          {bays.map((c, i) => c
            ? <button key={c.id} class="bay" onClick={() => open(c.id)} aria-label={`${carTitle(c.modelId)}, vitrinde ${fmtTL(c.ask)}`}><CarArt car={c} price={c.ask} /></button>
            : <button key={'e' + i} class="bay bay--empty" onClick={() => setTab(stock.length ? 'garaj' : 'ilanlar')}>{stock.length ? 'Garajdan araç koy' : 'Boş park yeri'}</button>)}
        </div>
      </section>

      <div class="wrap stack">
        <div class="card">
          <h2 class="h">Müşteriler</h2>
          {game.visitors.length ? (
            <ul class="list">
              {game.visitors.map((v) => {
                const npc = game.npcs[v.npcId], car = game.cars[v.carId];
                if (!npc || !car) return null;
                return (
                  <li key={v.npcId} class="visitor">
                    <span><b>{npc.name}</b> <span class="muted">· {personaLabel(npc.persona)}</span><br />{carTitle(car.modelId)} ile ilgileniyor · {fmtClock(v.leavesMin)}'e kadar bekler</span>
                    <button class="btn btn--primary" onClick={() => act((s) => startSell(s, v.npcId))}>Konuş</button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p class="muted">
              {!openNow ? 'Galeri kapalı. Müşteriler yarın 09:00\'da gelmeye başlar.'
                : !cars.length ? 'Vitrin boş. Araç koymadan müşteri gelmez.'
                : game.nextCustomerMin !== null ? `Şu an müşteri yok. Sıradaki müşteri yaklaşık ${fmtClock(game.nextCustomerMin)}'de.`
                : 'Bugün başka müşteri beklenmiyor. Fiyatları düşürmek müşteri getirir.'}
            </p>
          )}
        </div>

        {sale && game.cars[sale.carId] && (
          <div class="card stack">
            <h2 class="h">Son satış</h2>
            <p class="row" style={{ justifyContent: 'space-between', margin: 0 }}>
              <span>{carTitle(game.cars[sale.carId].modelId)}</span>
              <span class={`delta num ${sale.profit >= 0 ? 'delta--up' : 'delta--down'}`}>{sale.profit >= 0 ? '+' : '−'}{fmtTL(Math.abs(sale.profit))}</span>
            </p>
            {bonus > 0 && !sale.bonusClaimed && (
              <AdButton title="Satış kârına +%30" reward={`+${fmtTL(bonus)}`} left={left} cap={AD_CAPS.x2Sale} onClick={() => watchAd('x2Sale', (s) => claimX2Sale(s))} />
            )}
            {sale.bonusClaimed && <p class="muted" style={{ margin: 0 }}>Bonus alındı.</p>}
          </div>
        )}

        <div class="row">
          {confirmEnd || !openNow ? (
            <button class="btn btn--primary" onClick={() => { setConfirmEnd(false); act(endDay); }}>
              {openNow ? 'Evet, günü bitir (müşteriler gider)' : 'Günü bitir'}
            </button>
          ) : (
            <button class="btn btn--secondary" onClick={() => setConfirmEnd(true)}>Günü erken bitir</button>
          )}
          {confirmEnd && openNow && <button class="btn btn--ghost" onClick={() => setConfirmEnd(false)}>Vazgeç</button>}
        </div>
      </div>
    </>
  );
}

/** Flama ipi: genişliğe göre çizilir */
function Flags() {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = ref.current!;
    const cols = ['var(--c-danger)', 'var(--c-accent)', 'var(--c-info)', 'var(--c-on-asphalt)', 'var(--c-success)'];
    const draw = () => {
      const W = svg.clientWidth;
      if (!W) return;
      const n = Math.max(8, Math.round(W / 34)), sag = 26;
      let d = `<path d="M0,8Q${W / 2},${8 + sag * 2} ${W},8" fill="none" stroke="var(--c-border-input)" stroke-width="1.5"/>`;
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) * W) / n, y = 8 + sag * 4 * (x / W) * (1 - x / W);
        d += `<path d="M${(x - 11).toFixed(1)},${(y - 1).toFixed(1)}L${(x + 11).toFixed(1)},${(y + 1).toFixed(1)}L${x.toFixed(1)},${(y + 22).toFixed(1)}Z" fill="${cols[i % 5]}"/>`;
      }
      svg.innerHTML = d;
    };
    const flagObserver = new ResizeObserver(draw);
    flagObserver.observe(svg);
    return () => flagObserver.disconnect();
  }, []);
  return <svg class="flags" ref={ref} aria-hidden="true" />;
}
