import { useEffect } from 'preact/hooks';
import { owned, showroom } from '../../engine/game';
import type { SaveFile } from '../../engine/types';
import { useStore, type Tab } from '../../store';

/** S02 Eğitim: "dayının galerisi". Her adım oyunda yapılınca kendiliğinden geçer; istenirse atlanır. */
interface Step { title: string; text: string; done?: (s: SaveFile, tab: Tab) => boolean }
const STEPS: Step[] = [
  { title: 'Dayının galerisi artık senin', text: 'Dayın emekli oldu, galeriyi ve kasadaki 750.000 TL\'yi sana bıraktı. Ucuza al, iyi sat, galeriyi büyüt.' },
  { title: 'İlanlara bak', text: 'Alttaki menüden İlanlar\'a gir. Her gün yeni satıcılar araç ilan eder.', done: (_, tab) => tab === 'ilanlar' },
  { title: 'Ekspertiz yaptır', text: 'Bir ilana dokun. Satıcının sözüne güvenme: ekspertiz gizli boyayı, değişen parçayı ve tramer kaydını ortaya çıkarır.', done: (s) => s.today.inspected > 0 || s.today.bought > 0 },
  { title: 'Pazarlık et, satın al', text: 'Satıcının ilk fiyatı hep şişkindir. Piyasa aralığının altından teklif ver, sabırsızlanırsa biraz yüksel.', done: (s) => owned(s).length > 0 },
  { title: 'Vitrine koy', text: 'Garaj\'da aracı aç, satış fiyatını belirle ve vitrine koy. Vitrin boşken müşteri gelmez.', done: (s) => showroom(s).length > 0 || s.today.sales > 0 },
  { title: 'İlk satış', text: 'Galeri\'de müşteri bekle ve konuş. Satıştan sonra evrakı seçersin: faturasız satış vergiden kurtarır ama Maliye hafta sonu bakabilir.', done: (s) => s.today.sales > 0 || !!s.lastSale },
  { title: 'Hazırsın', text: 'Günlük görevler ve reklam sandığı Hediye\'de. Kazandıkça Galeri\'deki "Galeriyi geliştir" ile park yeri ve lift ekle.' }
];

export function Coach() {
  const game = useStore((s) => s.game)!, tab = useStore((s) => s.tab), act = useStore((s) => s.act);
  const i = game.tutorial;
  const step = i === null ? undefined : STEPS[i];
  const done = !!step?.done?.(game, tab);
  useEffect(() => { if (done) act((s) => { s.tutorial = (s.tutorial ?? 0) + 1; }); }, [done, i]);
  if (!step || i === null) return null;
  const last = i === STEPS.length - 1;
  const next = () => act((s) => { s.tutorial = last ? null : (s.tutorial ?? 0) + 1; });
  return (
    <aside class="card coach" aria-label="Eğitim" aria-live="polite">
      <div class="row between"><span class="muted small">Eğitim · {i + 1}/{STEPS.length}</span>{!last && <button class="btn btn--ghost btn--sm" onClick={() => act((s) => { s.tutorial = null; })}>Eğitimi atla</button>}</div>
      <b>{step.title}</b>
      <span class="small">{step.text}</span>
      {!step.done && <button class="btn btn--primary btn--sm" onClick={next}>{i === 0 ? 'Başlayalım' : 'Bitir'}</button>}
    </aside>
  );
}
