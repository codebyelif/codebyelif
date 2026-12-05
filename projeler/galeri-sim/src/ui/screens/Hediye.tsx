import { fmtTL } from '../../engine/core';
import { AD_CAPS, adLeft } from '../../engine/game';
import { CHESTS, adsToday, chestClaimed, chestMoney, claimChest, claimQuest, questLabel, questProgress } from '../../engine/progress';
import type { SaveFile } from '../../engine/types';
import { useStore } from '../../store';
import { Stat } from '../components/bits';

/** Reklam hakkı nerede kullanılır */
const PLACES: [keyof typeof AD_CAPS, string, string][] = [
  ['x2Sale', 'Satış kârına +%30', 'Galeri, satıştan sonra'],
  ['ekspertiz', 'Ücretsiz ekspertiz', 'İlan detayı'],
  ['tamirBitir', 'Tamiri hemen bitir', 'Garaj, tamirdeki araç'],
  ['ilanYenile', 'İlanları yenile', 'İlanlar'],
  ['musteriCagir', 'Müşteri çağır', 'Galeri, vitrin doluyken'],
  ['gunSonu', 'Gün sonu bonusu', 'Gün raporu'],
  ['avukat', 'Avukat tut', 'Maliye denetimi']
];

/** Alınabilecek ödül sayısı: alt menüdeki nokta */
export const giftsReady = (s: SaveFile) =>
  s.quests.filter((q) => !q.claimed && questProgress(s, q) >= q.target).length +
  CHESTS.filter((c, i) => !chestClaimed(s, i) && adsToday(s) >= c.at).length;

/** S17 Hediye: günlük görevler, reklam sandığı, reklam hakları */
export function Hediye() {
  const game = useStore((s) => s.game)!, act = useStore((s) => s.act);
  const seen = adsToday(game), top = CHESTS[CHESTS.length - 1].at;
  return (
    <div class="wrap stack">
      <h1 class="h">Hediye</h1>

      <section class="card stack" aria-labelledby="h-gorev">
        <div class="row between"><h2 class="h" id="h-gorev">Günlük görevler</h2><span class="muted small">Gün bitince yenilenir</span></div>
        <ul class="jobs">
          {game.quests.map((q, i) => {
            const done = questProgress(game, q), ready = done >= q.target;
            return (
              <li key={i}>
                <span class="grow">
                  <b>{questLabel(q)}</b>
                  <Stat label="İlerleme" value={done} max={q.target} text={q.kind === 'kar' ? fmtTL(done) : `${done}/${q.target}`} />
                </span>
                {q.claimed ? <span class="badge badge--ok">Alındı</span>
                  : <button class="btn btn--primary btn--sm" disabled={!ready} onClick={() => act((s) => claimQuest(s, i))}>{fmtTL(q.reward)} al</button>}
              </li>
            );
          })}
        </ul>
      </section>

      <section class="card stack" aria-labelledby="h-sandik">
        <div class="row between"><h2 class="h" id="h-sandik">Reklam sandığı</h2><span class="muted small">Bugün {seen} reklam</span></div>
        <Stat label="Reklam" value={Math.min(seen, top)} max={top} text={`${Math.min(seen, top)}/${top}`} tone="warn" />
        <ul class="jobs">
          {CHESTS.map((c, i) => {
            const claimed = chestClaimed(game, i), ready = seen >= c.at;
            return (
              <li key={c.name}>
                <span><b>{c.name}</b><span class="muted small">{c.at} reklam · {fmtTL(chestMoney(game, i))} · {c.xp} XP{c.rep ? ' · itibar +1' : ''}</span></span>
                {claimed ? <span class="badge badge--ok">Açıldı</span>
                  : ready ? <button class="btn btn--primary btn--sm" onClick={() => act((s) => claimChest(s, i))}>Aç</button>
                  : <span class="muted small">{c.at - seen} reklam kaldı</span>}
              </li>
            );
          })}
        </ul>
      </section>

      <section class="card stack" aria-labelledby="h-hak">
        <h2 class="h" id="h-hak">Bugünkü reklam hakların</h2>
        <ul class="jobs">
          {PLACES.map(([k, name, where]) => (
            <li key={k}><span><b>{name}</b><span class="muted small">{where}</span></span><span class="num">{adLeft(game, k)}/{AD_CAPS[k]}</span></li>
          ))}
        </ul>
        <p class="muted small" style={{ margin: 0 }}>Reklamlar isteğe bağlı. İzlemeden de her şeyi yapabilirsin, yalnızca daha yavaş ilerlersin.</p>
      </section>
    </div>
  );
}
