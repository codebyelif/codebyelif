import { useState } from 'preact/hooks';
import { newGame } from '../../engine/game';
import { exportSave, importSave } from '../../services/save';
import { useStore } from '../../store';
import { Sheet } from '../components/bits';

/** S22 Ayarlar: kayıt yedeği, eğitim, yeni oyun */
export function Ayarlar() {
  const game = useStore((s) => s.game)!, act = useStore((s) => s.act), replace = useStore((s) => s.replaceGame), toast = useStore((s) => s.toast);
  const close = () => useStore.getState().openSheet(null);
  const [sure, setSure] = useState(false);

  const download = () => {
    const url = URL.createObjectURL(new Blob([exportSave(game)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `galeri-kayit-gun${game.player.day}.json` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast({ kind: 'ok', text: 'Kayıt dosyası indirildi.' });
  };
  const upload = async (e: Event) => {
    const f = (e.currentTarget as HTMLInputElement).files?.[0];
    if (!f) return;
    const file = importSave(await f.text());
    if (!file) return toast({ kind: 'bad', text: 'Bu dosya okunamadı. Oyundan indirilen bir kayıt seç.' });
    replace(file);
    toast({ kind: 'ok', text: `Kayıt yüklendi: ${file.player.day}. gün.` });
  };

  return (
    <Sheet title="Ayarlar" onClose={close}>
      <div class="row between"><h2 class="modal__title">Ayarlar</h2><button class="btn btn--ghost btn--sm" onClick={close}>Kapat</button></div>

      <section class="card stack">
        <b>Kayıt</b>
        <span class="muted small">Oyun bu cihaza kendiliğinden kaydedilir. Başka cihaza taşımak ya da yedeklemek için dosya indir.</span>
        <div class="row">
          <button class="btn btn--secondary btn--sm" onClick={download}>Kaydı indir</button>
          <label class="btn btn--secondary btn--sm file">Kayıt yükle<input type="file" accept="application/json,.json" onChange={upload} /></label>
        </div>
      </section>

      <section class="card stack">
        <b>Eğitim</b>
        <span class="muted small">İlk adımları gösteren kısa rehber.</span>
        <div class="row"><button class="btn btn--secondary btn--sm" onClick={() => { act((s) => { s.tutorial = 0; }); close(); }}>Eğitimi baştan göster</button></div>
      </section>

      <section class="card stack">
        <b>Yeni oyun</b>
        <span class="muted small">Galeri, kasa ve bütün ilerleme sıfırlanır. Önce kaydı indirmen iyi olur.</span>
        <div class="row">
          {!sure ? <button class="btn btn--danger btn--sm" onClick={() => setSure(true)}>Yeni oyuna başla</button> : (
            <>
              <button class="btn btn--danger btn--sm" onClick={() => { replace(newGame()); toast({ kind: 'ok', text: 'Yeni oyun başladı.' }); }}>Evet, her şeyi sil</button>
              <button class="btn btn--ghost btn--sm" onClick={() => setSure(false)}>Vazgeç</button>
            </>
          )}
        </div>
      </section>

      <p class="muted small" style={{ margin: 0 }}>Galeri Simülatörü · sürüm 0.3 · Reklamlar şimdilik test reklamı. İngilizce dil desteği sonraki sürümlerde.</p>
    </Sheet>
  );
}
