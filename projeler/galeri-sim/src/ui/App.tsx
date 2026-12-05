import { fmtClock, fmtTL } from '../engine/core';
import { isOpen, needXp } from '../engine/game';
import { useStore, type Tab } from '../store';
import { Icon, Stat } from './components/bits';
import { CarDetail } from './screens/CarDetail';
import { Finans, Hediye } from './screens/Finans';
import { Galeri } from './screens/Galeri';
import { Garaj } from './screens/Garaj';
import { Ilanlar } from './screens/Ilanlar';
import { Pazarlik } from './screens/Pazarlik';

const NAV: [Tab, string, Parameters<typeof Icon>[0]['name']][] = [
  ['galeri', 'Galeri', 'home'], ['ilanlar', 'İlanlar', 'search'], ['garaj', 'Garaj', 'wrench'], ['finans', 'Finans', 'chart'], ['hediye', 'Hediye', 'gift']
];

export function App() {
  const game = useStore((s) => s.game), tab = useStore((s) => s.tab), detail = useStore((s) => s.detail);
  if (!game) return <div class="boot">Galeri açılıyor…</div>;
  const p = game.player;
  const Screen = { galeri: Galeri, ilanlar: Ilanlar, garaj: Garaj, finans: Finans, hediye: Hediye }[tab];
  return (
    <div class="shell">
      <header class="topbar hud">
        <span class="money num" aria-label="Kasa">{fmtTL(p.money)}</span>
        <Stat label="İtibar" value={p.rep} />
        <span class="clock">
          Gün {p.day} · {fmtClock(p.minute)}{!isOpen(game) && ' · kapalı'}
          <small class="lv">Sv {p.level} · {p.xp}/{needXp(p.level)} XP</small>
        </span>
      </header>
      <main class="screen"><Screen /></main>
      <BottomNav />
      {detail && game.cars[detail] && !game.deal && <CarDetail carId={detail} />}
      {game.deal && <Pazarlik />}
      <AdOverlay />
      <Toasts />
    </div>
  );
}

function BottomNav() {
  const tab = useStore((s) => s.tab), setTab = useStore((s) => s.setTab), game = useStore((s) => s.game)!;
  const dots: Partial<Record<Tab, number>> = { galeri: game.visitors.length, ilanlar: game.listings.length };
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
