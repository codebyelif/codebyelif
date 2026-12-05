import { fmtTL } from '../../engine/core';
import { UPGRADES, buyUpgrade, nextCost, upgradeMax } from '../../engine/progress';
import type { UpgradeKey } from '../../engine/types';
import { useStore } from '../../store';
import { Sheet } from '../components/bits';

const ICON: Record<UpgradeKey, string> = { park: 'P', lift: '⚙', acc: '₺', sign: '★' };

/** S14 Galeriyi geliştir: park yeri, lift, muhasebeci, ışıklı tabela */
export function Gelistir() {
  const game = useStore((s) => s.game)!, act = useStore((s) => s.act), close = () => useStore.getState().openSheet(null);
  return (
    <Sheet title="Galeriyi geliştir" onClose={close}>
      <div class="row between"><h2 class="modal__title">Galeriyi geliştir</h2><button class="btn btn--ghost btn--sm" onClick={close}>Kapat</button></div>
      {(Object.keys(UPGRADES) as UpgradeKey[]).map((k) => {
        const u = UPGRADES[k], lv = game.upgrades[k], cost = nextCost(game, k), max = upgradeMax(k);
        return (
          <div key={k} class="card upg">
            <span class="upg__icon" aria-hidden="true">{ICON[k]}</span>
            <span class="upg__name">{u.label}</span>
            <span class="upg__lv">Seviye {lv - u.base}/{max - u.base} · {u.desc(lv)}</span>
            {cost === null ? <span class="badge badge--ok">En üst seviye</span> : (
              <div class="row between">
                <span class="muted small">Sonraki: {u.desc(lv + 1)}</span>
                <button class="btn btn--primary btn--sm" disabled={cost > game.player.money} onClick={() => act((s) => buyUpgrade(s, k))}>{fmtTL(cost)}</button>
              </div>
            )}
          </div>
        );
      })}
    </Sheet>
  );
}
