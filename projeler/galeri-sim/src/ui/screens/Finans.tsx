import { carTitle } from '../../engine/catalog';
import { fmtTL } from '../../engine/core';
import { useStore } from '../../store';

const TYPE = { alis: 'Alış', satis: 'Satış', reklam: 'Reklam ödülü' } as const;

/** S12 Finans (M1: son hareketler). Vergi, kredi ve grafik M2'de. */
export function Finans() {
  const game = useStore((s) => s.game)!;
  const today = game.ledger.filter((t) => t.day === game.player.day);
  const net = today.reduce((a, t) => a + t.amount, 0);
  const rows = game.ledger.slice(-15).reverse();
  return (
    <div class="wrap stack">
      <div class="row between"><h1 class="h">Finans</h1><span class={`delta num ${net >= 0 ? 'delta--up' : 'delta--down'}`}>Bugün {net >= 0 ? '+' : '−'}{fmtTL(Math.abs(net))}</span></div>
      <div class="card">
        {!rows.length ? <p class="muted" style={{ margin: 0 }}>Henüz hareket yok. İlk alım-satımın burada görünecek.</p> : (
          <div class="scroll"><table class="ledger">
            <thead><tr><th>Gün</th><th>İşlem</th><th>Araç</th><th class="r">Tutar</th></tr></thead>
            <tbody>{rows.map((t, i) => (
              <tr key={i}><td class="num">{t.day}</td><td>{TYPE[t.type]}</td><td>{t.carId && game.cars[t.carId] ? carTitle(game.cars[t.carId].modelId) : '—'}</td>
                <td class={`r num ${t.amount >= 0 ? 'delta--up' : 'delta--down'}`}>{t.amount >= 0 ? '+' : '−'}{fmtTL(Math.abs(t.amount))}</td></tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
    </div>
  );
}

/** S17 Hediye: görevler, çark ve reklam sandığı M2'de */
export function Hediye() {
  return (
    <div class="wrap stack">
      <h1 class="h">Hediye</h1>
      <div class="card muted">Günlük görevler, şans çarkı ve reklam sandığı bir sonraki sürümde burada olacak.</div>
    </div>
  );
}
