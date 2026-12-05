import { fmtClock, fmtDate, fmtTL, round1000 } from '../engine/core';
import { AD_CAPS, adLeft, isOpen, needXp } from '../engine/game';
import { resolveAudit } from '../engine/tax';
import { useStore, type Tab } from '../store';
import { AdButton, Icon, Sheet, Stat } from './components/bits';
import { Coach } from './components/Coach';
import { Ayarlar } from './screens/Ayarlar';
import { CarDetail } from './screens/CarDetail';
import { Finans } from './screens/Finans';
import { Gelistir } from './screens/Gelistir';
import { Hediye, giftsReady } from './screens/Hediye';
import { Rapor } from './screens/Rapor';
import { Galeri } from './screens/Galeri';
import { Garaj } from './screens/Garaj';
import { Ilanlar } from './screens/Ilanlar';
import { Pazarlik } from './screens/Pazarlik';

const NAV: [Tab, string, Parameters<typeof Icon>[0]['name']][] = [
  ['galeri', 'Galeri', 'home'], ['ilanlar', 'İlanlar', 'search'], ['garaj', 'Garaj', 'wrench'], ['finans', 'Finans', 'chart'], ['hediye', 'Hediye', 'gift']
];

export function App() {
  const game = useStore((s) => s.game), tab = useStore((s) => s.tab), detail = useStore((s) => s.detail), sheet = useStore((s) => s.sheet);
  if (!game) return <div class="boot">Galeri açılıyor…</div>;
  const p = game.player;
  const Screen = { galeri: Galeri, ilanlar: Ilanlar, garaj: Garaj, finans: Finans, hediye: Hediye }[tab];
  return (
    <div class="shell">
      <header class="topbar hud">
        <span class="money num" aria-label="Kasa">{fmtTL(p.money)}</span>
        <Stat label="İtibar" value={p.rep} />
        <span class="clock">
          {fmtDate(p.day)} · {fmtClock(p.minute)}{!isOpen(game) && ' · kapalı'}
          <small class="lv">Gün {p.day} · Sv {p.level} · {p.xp}/{needXp(p.level)} XP</small>
        </span>
        <button class="gear" aria-label="Ayarlar" onClick={() => useStore.getState().openSheet('ayarlar')}><Icon name="gear" /></button>
      </header>
      <main class="screen">{game.tutorial !== null && <div class="wrap coach-wrap"><Coach /></div>}<Screen /></main>
      <BottomNav />
      {detail && game.cars[detail] && !game.deal && <CarDetail carId={detail} />}
      {game.deal && <Pazarlik />}
      {sheet === 'gelistir' && !game.deal && <Gelistir />}
      {sheet === 'ayarlar' && !game.deal && <Ayarlar />}
      {game.report && !game.deal && <Rapor />}
      {game.audit && !game.deal && !game.report && <Denetim />}
      <AdOverlay />
      <Toasts />
    </div>
  );
}

function BottomNav() {
  const tab = useStore((s) => s.tab), setTab = useStore((s) => s.setTab), game = useStore((s) => s.game)!;
  const dots: Partial<Record<Tab, number>> = { galeri: game.visitors.length, ilanlar: game.listings.length, hediye: giftsReady(game) };
  return (
    <nav class="nav" aria-label="Ana menü">
      {NAV.map(([id, label, icon]) => (
        <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
          <Icon name={icon} />{label}
          {!!dots[id] && <span class="dot">{dots[id]}</span>}
        </button>
      ))}
    </nav>
  );
}

function Toasts() {
  const toasts = useStore((s) => s.toasts);
  return (
    <div class="toasts" role="status" aria-live="polite">
      {toasts.map((t) => <div key={t.id} class={`toast${t.kind === 'ok' ? '' : ' toast--' + t.kind}`}>{t.text}</div>)}
    </div>
  );
}

/** S13 Maliye denetimi: kapatılamaz, ceza ödenir ya da avukat (reklam) yarıya indirir */
function Denetim() {
  const game = useStore((s) => s.game)!, act = useStore((s) => s.act), watchAd = useStore((s) => s.watchAd);
  const a = game.audit!, half = round1000(a.fine / 2);
  return (
    <Sheet title="Maliye denetimi" onClose={() => { /* karar vermeden kapanmaz */ }}>
      <h2 class="modal__title">Maliye denetimi</h2>
      <p style={{ margin: 0 }}>Müfettiş faturasız satışlardan <b class="num">{fmtTL(a.evaded)}</b> vergi kaçtığını buldu. Ceza kaçan verginin 3 katı: <b class="num">{fmtTL(a.fine)}</b>. İtibarın 10 puan düştü.</p>
      <AdButton title="Avukat tut" reward={`Ceza yarıya iner: ${fmtTL(half)}`} left={adLeft(game, 'avukat')} cap={AD_CAPS.avukat} onClick={() => watchAd('avukat', (s) => resolveAudit(s, true))} />
      <button class="btn btn--primary" onClick={() => act((s) => resolveAudit(s))}>Cezayı öde · {fmtTL(a.fine)}</button>
      {a.fine > game.player.money && <p class="muted small" style={{ margin: 0 }}>Kasa eksiye düşecek. Araç satarak kapatırsın; o zamana kadar alım yapamazsın.</p>}
    </Sheet>
  );
}

function AdOverlay() {
  const ad = useStore((s) => s.ad);
  if (!ad) return null;
  return (
    <div class="scrim ad-scrim">
      <div class="modal" role="dialog" aria-modal="true" aria-label="Test reklamı">
        <h2 class="modal__title">Test reklamı</h2>
        <p class="muted">Gerçek reklam Android sürümünde gelecek. Ödül, reklam bitince verilir.</p>
        <span class="money num">{ad.left}</span>
      </div>
    </div>
  );
}
