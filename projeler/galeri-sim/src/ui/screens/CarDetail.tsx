import { useState } from 'preact/hooks';
import { COLOR_NAMES, TAVAN, carTitle } from '../../engine/catalog';
import { NOTER, fmtNum, fmtTL, round1000 } from '../../engine/core';
import { AD_CAPS, adLeft, listCar, showroom, startBuy, suggestedAsk, unlistCar } from '../../engine/game';
import { hasSurprise, shownMech, shownParts, valueRange } from '../../engine/market';
import { finishRepairNow, inRepair, inspect, inspectCost, repairOptions, startRepair, surprises } from '../../engine/workshop';
import type { Car } from '../../engine/types';
import { useStore } from '../../store';
import { AdButton, CarArt, PartBadges, PartsMap, Plate, Sheet, appealLabel, kmNote, personaLabel, vitrinDays } from '../components/bits';

/** S05 Araç detayı: ilan, stok, vitrin ve satıldı durumları. S06 ekspertiz ve S09 tamir burada. */
export function CarDetail({ carId }: { carId: string }) {
  const game = useStore((s) => s.game)!, act = useStore((s) => s.act), close = () => useStore.getState().openDetail(null);
  const car = game.cars[carId];
  const listing = game.listings.find((l) => l.carId === carId);
  const [ask, setAsk] = useState(car.status === 'vitrin' ? car.ask : suggestedAsk(game, car));
  const [lo, hi] = valueRange(game, car);
  const repairing = inRepair(game, carId);
  const parkFull = car.status === 'stok' && showroom(game).length >= game.upgrades.park;
  const profitAtAsk = ask - car.boughtFor - car.spent;
  const km = kmNote(game, car), days = vitrinDays(game, car);

  return (
    <Sheet title={carTitle(car.modelId)} onClose={close}>
      <div class="row between"><h2 class="modal__title">{carTitle(car.modelId)}</h2><button class="btn btn--ghost btn--sm" onClick={close} aria-label="Kapat">Kapat</button></div>
      <div class="car-card__art"><CarArt car={car} /></div>
      <div class="row"><Plate text={car.plate} /><span class="muted">{COLOR_NAMES[car.color]}</span></div>
      <dl class="specs">
        <div><dt>Model yılı</dt><dd class="num">{car.year}</dd></div>
        <div><dt>Kilometre</dt><dd class="num">{fmtNum(car.km)} km</dd></div>
        <div><dt>Yılda ortalama</dt><dd class={`num${km.tone ? ' delta--' + km.tone : ''}`}>{fmtNum(km.per)} km · {km.label}</dd></div>
        <div><dt>Ruhsat</dt><dd>{car.owners === 1 ? 'Tek sahibinden' : `${car.owners}. sahibi`}</dd></div>
        <div><dt>Servis bakımı</dt><dd>{car.service ? 'Kayıtlı' : 'Yok'}</dd></div>
        <div><dt>Yakıt</dt><dd>{car.fuel}</dd></div>
        <div><dt>Vites</dt><dd>{car.gear}</dd></div>
        <div><dt>Mekanik{car.inspected ? '' : ' (beyan)'}</dt><dd class="num">%{shownMech(car)}</dd></div>
        <div><dt>Piyasa</dt><dd class="num">{fmtNum(lo / 1000)}–{fmtNum(hi / 1000)} bin TL</dd></div>
        <div><dt>Alıcı ilgisi</dt><dd>{appealLabel(game, car)}</dd></div>
        {days !== null && <div><dt>Vitrinde</dt><dd class="num">{days ? `${days} gündür` : 'bugün kondu'}</dd></div>}
      </dl>
      {shownParts(car)[TAVAN] === 'd' && <p class="small" style={{ margin: 0 }}><b>Tavan değişen:</b> araç takla atmış olabilir. Piyasada en ağır kusurdur; fiyat buna göre düşük.</p>}
      {days !== null && days > 10 && <p class="muted small" style={{ margin: 0 }}>İlan bayatladı, alıcılar daha az ilgileniyor. Fiyatı düşürürsen ilan tazelenir.</p>}
      <PartBadges car={car} />
      {car.status !== 'satildi' && <PartsMap car={car} />}

      {listing && (
        <div class="stack">
          <Ekspertiz car={car} />
          <p class="row between" style={{ margin: 0 }}>
            <span>Satıcı: <b>{game.npcs[listing.sellerId]?.name}</b> <span class="muted">· {personaLabel(game.npcs[listing.sellerId]?.persona ?? 'acemi')}</span></span>
            <span class="money num" style={{ color: 'var(--c-text)' }}>{fmtTL(listing.price)}</span>
          </p>
          <span class="muted small">Alışta noter masrafı {fmtTL(NOTER)} senden; satışta alıcıdan.</span>
          <button class="btn btn--primary" onClick={() => { act((s) => startBuy(s, carId)); close(); }}>Pazarlık et</button>
        </div>
      )}

      {car.status === 'stok' && <Tamir car={car} />}

      {(car.status === 'stok' || car.status === 'vitrin') && (
        <div class="stack">
          <label class="field">
            <span>Satış fiyatı</span>
            <input type="number" inputMode="numeric" step={1000} min={1000} value={ask} onInput={(e) => setAsk(+(e.currentTarget as HTMLInputElement).value || 0)} />
          </label>
          <p class="muted small num" style={{ margin: 0 }}>
            Maliyet {fmtTL(car.boughtFor + car.spent)} · bu fiyatla {profitAtAsk >= 0 ? 'kâr' : 'zarar'} {fmtTL(Math.abs(profitAtAsk))}. Yüksek fiyat müşteriyi azaltır.
          </p>
          <div class="row">
            {car.status === 'stok' && (
              <button class="btn btn--primary" disabled={parkFull || ask < 1000 || !!repairing} onClick={() => { act((s) => listCar(s, carId, round1000(ask))); close(); }}>
                {repairing ? 'Araç tamirde' : parkFull ? 'Park yeri dolu' : 'Vitrine koy'}
              </button>
            )}
            {car.status === 'vitrin' && (
              <>
                <button class="btn btn--primary" disabled={ask < 1000} onClick={() => act((s) => listCar(s, carId, round1000(ask)))}>Fiyatı güncelle</button>
                <button class="btn btn--secondary" onClick={() => act((s) => unlistCar(s, carId))}>Vitrinden al</button>
              </>
            )}
          </div>
          {car.status === 'vitrin' && <p class="muted small" style={{ margin: 0 }}>Tamir için önce vitrinden al.</p>}
        </div>
      )}

      {car.status === 'satildi' && <p class="muted" style={{ margin: 0 }}>{car.soldDay}. gün {fmtTL(car.soldFor ?? 0)}'ye satıldı.</p>}
    </Sheet>
  );
}

/** S06: ücretli ya da reklamla ekspertiz; sonuçta beyan edilmeyen kusurlar listelenir */
function Ekspertiz({ car }: { car: Car }) {
  const game = useStore((s) => s.game)!, act = useStore((s) => s.act), watchAd = useStore((s) => s.watchAd);
  if (car.inspected) {
    const found = surprises(car);
    return hasSurprise(car)
      ? <div class="card stack"><b>Ekspertiz raporu: satıcının söylemedikleri</b><ul class="found">{found.map((f) => <li key={f}>{f}</li>)}</ul><span class="muted small">Satıcı fiyatı gerçeğe yaklaştırdı. Yine de pazarlık senin elinde.</span></div>
      : <div class="card"><b>Ekspertiz raporu temiz.</b> <span class="muted">Beyan doğru çıktı.</span></div>;
  }
  const cost = inspectCost(game, car);
  return (
    <div class="card stack">
      <span><b>Ekspertiz yapılmadı.</b> <span class="muted">Gördüğün bilgiler satıcının beyanı. Bazı satıcılar kusur saklar.</span></span>
      <div class="row">
        <button class="btn btn--secondary" disabled={cost > game.player.money} onClick={() => act((s) => inspect(s, car.id))}>Ekspertiz yaptır · {fmtTL(cost)}</button>
      </div>
      <AdButton title="Ücretsiz ekspertiz" reward={`${fmtTL(cost)} cebinde kalır`} left={adLeft(game, 'ekspertiz')} cap={AD_CAPS.ekspertiz} onClick={() => watchAd('ekspertiz', (s) => inspect(s, car.id, true))} />
    </div>
  );
}

/** S09: lift sayısı kadar iş aynı anda; süre gerçek zamanla işler */
function Tamir({ car }: { car: Car }) {
  const game = useStore((s) => s.game)!, act = useStore((s) => s.act), watchAd = useStore((s) => s.watchAd);
  const job = inRepair(game, car.id);
  if (job) {
    const left = Math.max(0, Math.ceil((job.endsAt - Date.now()) / 1000));
    const pct = Math.min(100, Math.round(((job.total - left * 1000) / job.total) * 100));
    return (
      <div class="card stack">
        <div class="timer" role="progressbar" aria-label="Tamir ilerlemesi" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <span class="row between"><b>Tamirde</b><span class="num">{left} sn</span></span>
          <div class="timer__track"><div class="timer__fill" style={{ width: pct + '%' }} /></div>
        </div>
        <AdButton title="Tamiri hemen bitir" reward="Beklemeden vitrine" left={adLeft(game, 'tamirBitir')} cap={AD_CAPS.tamirBitir} onClick={() => watchAd('tamirBitir', (s) => finishRepairNow(s, car.id))} />
      </div>
    );
  }
  const opts = repairOptions(game, car);
  const liftBusy = game.repairs.length >= game.upgrades.lift;
  return (
    <div class="card stack">
      <div class="row between"><b>Tamirhane</b><span class="muted small num">Lift {game.repairs.length}/{game.upgrades.lift}</span></div>
      {!opts.length ? <span class="muted">Yapılacak tamir yok.</span> : (
        <ul class="jobs">
          {opts.map((o) => (
            <li key={o.kind + o.part}>
              <span>{o.label}<small class={`num ${o.gain >= o.cost ? 'delta--up' : 'muted'}`}>{fmtTL(o.cost)} · değer +{fmtTL(o.gain)} · {o.secs} sn</small></span>
              <button class="btn btn--secondary btn--sm" disabled={liftBusy || o.cost > game.player.money} onClick={() => act((s) => startRepair(s, car.id, o.kind, o.part))}>{liftBusy ? 'Lift dolu' : 'Başlat'}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
