import { useState } from 'preact/hooks';
import { COLOR_NAMES, carTitle } from '../../engine/catalog';
import { fmtNum, fmtTL, round1000 } from '../../engine/core';
import { listCar, showroom, startBuy, suggestedAsk, unlistCar } from '../../engine/game';
import { valueRange } from '../../engine/market';
import { useStore } from '../../store';
import { CarArt, PartBadges, Plate, Sheet, personaLabel } from '../components/bits';

/** S05 Araç detayı: ilan, stok, vitrin ve satıldı durumları */
export function CarDetail({ carId }: { carId: string }) {
  const game = useStore((s) => s.game)!, act = useStore((s) => s.act), close = () => useStore.getState().openDetail(null);
  const car = game.cars[carId];
  const listing = game.listings.find((l) => l.carId === carId);
  const [ask, setAsk] = useState(car.status === 'vitrin' ? car.ask : suggestedAsk(game, car));
  const [lo, hi] = valueRange(game, car);
  const parkFull = car.status === 'stok' && showroom(game).length >= game.upgrades.park;
  const profitAtAsk = ask - car.boughtFor - car.spent;

  return (
    <Sheet title={carTitle(car.modelId)} onClose={close}>
      <div class="row between"><h2 class="modal__title">{carTitle(car.modelId)}</h2><button class="btn btn--ghost btn--sm" onClick={close} aria-label="Kapat">Kapat</button></div>
      <div class="car-card__art"><CarArt car={car} /></div>
      <div class="row"><Plate text={car.plate} /><span class="muted">{COLOR_NAMES[car.color]}</span></div>
      <dl class="specs">
        <div><dt>Model yılı</dt><dd class="num">{car.year}</dd></div>
        <div><dt>Kilometre</dt><dd class="num">{fmtNum(car.km)} km</dd></div>
        <div><dt>Yakıt</dt><dd>{car.fuel}</dd></div>
        <div><dt>Vites</dt><dd>{car.gear}</dd></div>
        <div><dt>Mekanik</dt><dd class="num">%{car.mech}</dd></div>
        <div><dt>Piyasa</dt><dd class="num">{fmtNum(lo / 1000)}–{fmtNum(hi / 1000)} bin TL</dd></div>
      </dl>
      <PartBadges car={car} />

      {listing && (
        <div class="stack">
          <p class="row between" style={{ margin: 0 }}>
            <span>Satıcı: <b>{game.npcs[listing.sellerId]?.name}</b> <span class="muted">· {personaLabel(game.npcs[listing.sellerId]?.persona ?? 'acemi')}</span></span>
            <span class="money num" style={{ color: 'var(--c-text)' }}>{fmtTL(listing.price)}</span>
          </p>
          <button class="btn btn--primary" onClick={() => { act((s) => startBuy(s, carId)); close(); }}>Pazarlık et</button>
          <p class="muted small" style={{ margin: 0 }}>Ekspertiz bir sonraki sürümde. Şimdilik satıcının beyanına güveniyorsun.</p>
        </div>
      )}

      {(car.status === 'stok' || car.status === 'vitrin') && (
        <div class="stack">
          <label class="field">
            <span>Satış fiyatı</span>
            <input type="number" inputMode="numeric" step={1000} min={1000} value={ask} onInput={(e) => setAsk(+(e.currentTarget as HTMLInputElement).value || 0)} />
          </label>
          <p class="muted small num" style={{ margin: 0 }}>
            Alış {fmtTL(car.boughtFor)} · bu fiyatla {profitAtAsk >= 0 ? 'kâr' : 'zarar'} {fmtTL(Math.abs(profitAtAsk))}. Yüksek fiyat müşteriyi azaltır.
          </p>
          <div class="row">
            {car.status === 'stok' && (
              <button class="btn btn--primary" disabled={parkFull || ask < 1000} onClick={() => { act((s) => listCar(s, carId, round1000(ask))); close(); }}>
                {parkFull ? 'Park yeri dolu' : 'Vitrine koy'}
              </button>
            )}
            {car.status === 'vitrin' && (
              <>
                <button class="btn btn--primary" disabled={ask < 1000} onClick={() => act((s) => listCar(s, carId, round1000(ask)))}>Fiyatı güncelle</button>
                <button class="btn btn--secondary" onClick={() => act((s) => unlistCar(s, carId))}>Vitrinden al</button>
              </>
            )}
          </div>
        </div>
      )}

      {car.status === 'satildi' && <p class="muted" style={{ margin: 0 }}>{car.soldDay}. gün {fmtTL(car.soldFor ?? 0)}'ye satıldı.</p>}
    </Sheet>
  );
}
