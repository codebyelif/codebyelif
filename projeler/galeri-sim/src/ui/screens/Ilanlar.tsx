import { carTitle } from '../../engine/catalog';
import { useStore } from '../../store';
import { CarArt, PartBadges, Plate, carMeta, personaLabel, shortTL } from '../components/bits';

/** S04 İlanlar: günün ilanları */
export function Ilanlar() {
  const game = useStore((s) => s.game)!, open = useStore((s) => s.openDetail);
  return (
    <div class="wrap stack">
      <div class="row between"><h1 class="h">Bugünün ilanları</h1><span class="muted">{game.player.day}. gün · {game.listings.length} ilan</span></div>
      {!game.listings.length && <div class="card muted">Bugünkü ilanlar bitti. Günü bitirince yenileri düşer.</div>}
      <div class="cards">
        {game.listings.map((l) => {
          const c = game.cars[l.carId], seller = game.npcs[l.sellerId];
          if (!c || !seller) return null;
          return (
            <button key={c.id} class="card car-card" onClick={() => open(c.id)}>
              <div class="car-card__art"><CarArt car={c} /></div>
              <div class="car-card__row"><span class="car-card__title">{carTitle(c.modelId)}</span><Plate text={c.plate} /></div>
              <div class="car-card__meta num">{carMeta(c)}</div>
              <PartBadges car={c} />
              {l.price > game.player.money && <span class="muted small">Kasanı aşıyor; pazarlıkla inebilir.</span>}
              <div class="car-card__row between"><span class="tag"><small>SATILIK</small><strong class="num">{shortTL(l.price)}</strong></span><span class="muted">{seller.name} · {personaLabel(seller.persona)}</span></div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
