import { carTitle } from '../../engine/catalog';
import { fmtTL } from '../../engine/core';
import { owned, showroom } from '../../engine/game';
import { carValue } from '../../engine/market';
import { inRepair } from '../../engine/workshop';
import { useStore } from '../../store';
import { CarArt, PartBadges, Plate, carMeta, shortTL, vitrinDays } from '../components/bits';

/** S10 Stok (Garaj sekmesi): sahip olunan araçlar; tamir araç detayında */
export function Garaj() {
  const game = useStore((s) => s.game)!, open = useStore((s) => s.openDetail), setTab = useStore((s) => s.setTab);
  const cars = owned(game);
  const total = cars.reduce((a, c) => a + carValue(game, c), 0);
  return (
    <div class="wrap stack">
      <div class="row between"><h1 class="h">Garaj</h1><span class="muted num">Vitrin {showroom(game).length}/{game.upgrades.park} · piyasa değeri {fmtTL(total)}</span></div>
      {!cars.length && (
        <div class="card stack">
          <p class="muted" style={{ margin: 0 }}>Garajın boş. İlk aracını ilanlardan al.</p>
          <button class="btn btn--primary" onClick={() => setTab('ilanlar')}>İlanlara git</button>
        </div>
      )}
      <div class="cards">
        {cars.map((c) => (
          <button key={c.id} class="card car-card" onClick={() => open(c.id)}>
            <div class="car-card__art"><CarArt car={c} /></div>
            <div class="car-card__row"><span class="car-card__title">{carTitle(c.modelId)}</span><Plate text={c.plate} /></div>
            <div class="car-card__meta num">{carMeta(c)}</div>
            <PartBadges car={c} />
            <div class="car-card__row between">
              {c.status === 'vitrin' ? <span class="tag"><small>SATILIK</small><strong class="num">{shortTL(c.ask)}</strong></span> : <span class="badge">{inRepair(game, c.id) ? 'Tamirde' : 'Stokta'}</span>}
              <span class="muted num">{c.status === 'vitrin' ? `${vitrinDays(game, c) || 0}. gün · ` : ''}Alış {fmtTL(c.boughtFor)}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
