import { carTitle } from '../../engine/catalog';
import { SEASON, fmtDate, fmtTL, monthOf } from '../../engine/core';
import { fixedCosts } from '../../engine/progress';
import { auditChance, daysToWeekEnd } from '../../engine/tax';
import { useStore } from '../../store';
import { Stat } from '../components/bits';

const TYPE = { alis: 'Alış', satis: 'Satış', reklam: 'Reklam ödülü', tamir: 'Tamir', ekspertiz: 'Ekspertiz', vergi: 'Vergi', ceza: 'Vergi cezası', gelistirme: 'Geliştirme', gorev: 'Görev ödülü', noter: 'Noter', gider: 'Kira ve faturalar' } as const;

/** S12 Finans: vergi durumu ve son hareketler. Kredi ve grafik sonra. */
export function Finans() {
  const game = useStore((s) => s.game)!;
  const today = game.ledger.filter((t) => t.day === game.player.day);
  const net = today.reduce((a, t) => a + t.amount, 0);
  const rows = game.ledger.slice(-15).reverse();
  const risk = Math.round(auditChance(game) * 100), left = daysToWeekEnd(game);
  const fc = fixedCosts(game), season = SEASON[monthOf(game.player.day)];
  return (
    <div class="wrap stack">
      <div class="row between"><h1 class="h">Finans</h1><span class={`delta num ${net >= 0 ? 'delta--up' : 'delta--down'}`}>Bugün {net >= 0 ? '+' : '−'}{fmtTL(Math.abs(net))}</span></div>
      <div class="card stack">
        <div class="row between"><b>Vergi</b><span class="muted small">Hafta sonu {left === 1 ? 'bugün bitince' : `${left} gün sonra`}</span></div>
        <div class="row between"><span class="muted">Ödenecek vergi (faturalı satışların %20'si)</span><b class="num">{fmtTL(game.tax.pending)}</b></div>
        <div class="row between"><span class="muted">Bu hafta faturasız satışlarda kaçan vergi</span><b class="num">{fmtTL(game.tax.evaded)}</b></div>
        <Stat label="Denetim riski %" value={risk} tone={risk >= 40 ? 'bad' : risk >= 20 ? 'warn' : undefined} />
        <span class="muted small">Hafta sonunda vergi ödenir ve Maliye o haftanın kayıtlarına bakar. Temiz geçen haftada risk yarıya iner.</span>
      </div>
      <div class="card stack">
        <div class="row between"><b>Galeri giderleri</b><span class="muted small">Her hafta sonu</span></div>
        <div class="row between"><span class="muted">Dükkân kirası (park yeri ve lift büyüdükçe artar)</span><b class="num">{fmtTL(fc.kira)}</b></div>
        <div class="row between"><span class="muted">Elektrik ve su</span><b class="num">{fmtTL(fc.fatura)}</b></div>
        <div class="row between"><span class="muted">Mevsim · {fmtDate(game.player.day, true)}</span><b class={`num ${season >= 1 ? 'delta--up' : 'delta--down'}`}>Müşteri {season >= 1 ? '+' : '−'}%{Math.round(Math.abs(season - 1) * 100)}</b></div>
      </div>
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

