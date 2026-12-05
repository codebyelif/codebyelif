import { fmtTL } from '../../engine/core';
import { AD_CAPS, adLeft } from '../../engine/game';
import { newsById, newsEffect } from '../../engine/news';
import { DAY_BONUS_RATE, claimDayBonus, closeReport } from '../../engine/progress';
import { useStore } from '../../store';
import { AdButton, Sheet } from '../components/bits';

const signed = (n: number) => `${n >= 0 ? '+' : '−'}${fmtTL(Math.abs(n))}`;

/** S19 Gün sonu raporu: günün özeti, bonus reklamı, yeni günün haberi */
export function Rapor() {
  const game = useStore((s) => s.game)!, act = useStore((s) => s.act), watchAd = useStore((s) => s.watchAd);
  const r = game.report!, news = r.news ? newsById(r.news) : undefined;
  const close = () => act(closeReport);
  return (
    <Sheet title={`${r.day}. gün raporu`} onClose={close}>
      <h2 class="modal__title">{r.day}. gün kapandı</h2>
      <dl class="specs">
        <div><dt>Satılan araç</dt><dd class="num">{r.sales}</dd></div>
        <div><dt>Satış kârı</dt><dd class={`num ${r.profit >= 0 ? 'delta--up' : 'delta--down'}`}>{signed(r.profit)}</dd></div>
        <div><dt>Noter, ekspertiz, tamir</dt><dd class="num">{fmtTL(r.costs)}</dd></div>
        <div><dt>Kasa</dt><dd class={`num ${r.money >= 0 ? 'delta--up' : 'delta--down'}`}>{signed(r.money)}</dd></div>
        <div><dt>İtibar</dt><dd class="num">{r.rep >= 0 ? '+' : '−'}{Math.abs(r.rep)}</dd></div>
      </dl>
      {r.bonus > 0 && !r.bonusClaimed && (
        <AdButton title="Gün sonu bonusu" reward={`Net kârın %${DAY_BONUS_RATE * 100}'si: +${fmtTL(r.bonus)}`} left={adLeft(game, 'gunSonu')} cap={AD_CAPS.gunSonu} onClick={() => watchAd('gunSonu', (s) => claimDayBonus(s))} />
      )}
      {r.bonusClaimed && <p class="muted" style={{ margin: 0 }}>Bonus kasaya girdi.</p>}
      {r.events.map((e) => <p key={e} class="toast toast--warn" style={{ margin: 0 }}>{e}</p>)}
      {news && (
        <div class="card news">
          <span class="muted small">Yarının haberi</span>
          <b>{news.title}</b>
          <span class="small">{news.text}</span>
          <span class="small muted">{newsEffect(news)}</span>
        </div>
      )}
      <button class="btn btn--primary" onClick={close}>{game.player.day}. güne başla</button>
    </Sheet>
  );
}
