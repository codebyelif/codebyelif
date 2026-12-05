import { create } from 'zustand';
import { newGame, tick } from './engine/game';
import type { GameEvent, SaveFile } from './engine/types';
import { ads } from './services/ads';
import { createSaver } from './services/save';

export type Tab = 'galeri' | 'ilanlar' | 'garaj' | 'finans' | 'hediye';
const TABS: Tab[] = ['galeri', 'ilanlar', 'garaj', 'finans', 'hediye'];
export type SheetId = 'gelistir' | 'ayarlar';
export interface Toast { id: number; kind: GameEvent['kind']; text: string }

interface Store {
  game: SaveFile | null;
  tab: Tab;
  detail: string | null;
  sheet: SheetId | null;
  toasts: Toast[];
  ad: { placement: string; left: number } | null;
  /** Motor eylemini kopya durum üzerinde çalıştırır, olayları bildirime çevirir, kaydı planlar */
  act: (fn: (s: SaveFile) => GameEvent[] | void) => void;
  setTab: (t: Tab) => void;
  openDetail: (carId: string | null) => void;
  openSheet: (id: SheetId | null) => void;
  toast: (e: GameEvent) => void;
  watchAd: (placement: string, claim: (s: SaveFile) => GameEvent[]) => void;
  /** İçe aktarılan ya da yeni oyunla kaydı değiştir */
  replaceGame: (game: SaveFile) => void;
}

const saver = createSaver();
let toastId = 0;
const tabFromHash = (): Tab => (TABS as string[]).includes(location.hash.slice(1)) ? (location.hash.slice(1) as Tab) : 'galeri';

export const useStore = create<Store>((set, get) => ({
  game: null,
  tab: tabFromHash(),
  detail: null,
  sheet: null,
  toasts: [],
  ad: null,
  act: (fn) => {
    const cur = get().game;
    if (!cur) return;
    const next = structuredClone(cur);
    const ev = fn(next) || [];
    next.meta.updatedAt = Date.now();
    set({ game: next });
    saver.schedule(next);
    ev.forEach(get().toast);
  },
  setTab: (tab) => {
    set({ tab, detail: null, sheet: null });
    if (location.hash.slice(1) !== tab) history.replaceState(null, '', '#' + tab);
  },
  openDetail: (detail) => set({ detail }),
  openSheet: (sheet) => set({ sheet }),
  toast: (e) => {
    const t = { id: ++toastId, ...e };
    set({ toasts: [...get().toasts.slice(-1), t] });
    setTimeout(() => set({ toasts: get().toasts.filter((x) => x.id !== t.id) }), 3200);
  },
  replaceGame: (game) => {
    set({ game, detail: null, sheet: null, tab: 'galeri' });
    saver.schedule(game);
    history.replaceState(null, '', '#galeri');
  },
  watchAd: (placement, claim) => {
    if (get().ad || !ads.available()) return;
    set({ ad: { placement, left: 3 } });
    ads.show(placement, (left) => set({ ad: { placement, left } }))
      .then((ok) => { set({ ad: null }); if (ok) get().act(claim); })
      .catch(() => { set({ ad: null }); get().toast({ kind: 'warn', text: 'Reklam yüklenemedi. Oyun devam ediyor.' }); });
  }
}));

/** Açılış: kayıt varsa yükle, yoksa yeni oyun */
export async function boot(): Promise<void> {
  const loaded = await saver.load().catch(() => null);
  const game = loaded ?? newGame();
  useStore.setState({ game });
  if (!loaded) saver.schedule(game);
  addEventListener('hashchange', () => useStore.getState().setTab(tabFromHash()));
  addEventListener('pagehide', saver.flush);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saver.flush(); });
  // Saat: zaman damgasıyla; sekme gizliyken durur
  let last = performance.now();
  setInterval(() => {
    const now = performance.now(), dt = (now - last) / 1000;
    last = now;
    if (!document.hidden) useStore.getState().act((s) => tick(s, dt));
  }, 1000);
}
