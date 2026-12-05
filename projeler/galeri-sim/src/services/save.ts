import { createStore, get, set } from 'idb-keyval';
import { migrate } from '../engine/migrate';
import type { SaveFile } from '../engine/types';

/* İki yuvalı kayıt: her yazım sıradaki yuvaya gider ve sağlama taşır.
   Yüklemede sağlaması tutan en yeni yuva seçilir; yarım kalan yazım kaydı bozmaz.
   IndexedDB yoksa localStorage, o da yoksa bellek. */

interface Slot { seq: number; sum: string; at: number; data: string }

export function fnv1a(str: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export interface Backend { read(key: string): Promise<string | undefined>; write(key: string, val: string): Promise<void> }
const memory = new Map<string, string>();
const memBackend: Backend = { read: async (k) => memory.get(k), write: async (k, v) => { memory.set(k, v); } };

async function pickBackend(): Promise<Backend> {
  try {
    const store = createStore('galeri-sim', 'save');
    await set('probe', '1', store);
    return { read: async (k) => (await get<string>(k, store)) ?? undefined, write: (k, v) => set(k, v, store) };
  } catch { /* IndexedDB yok ya da engelli */ }
  try {
    localStorage.setItem('galeri-probe', '1');
    return { read: async (k) => localStorage.getItem(k) ?? undefined, write: async (k, v) => localStorage.setItem(k, v) };
  } catch { return memBackend; }
}

export function parseSlot(raw: string | undefined): (Slot & { file: SaveFile }) | null {
  if (!raw) return null;
  try {
    const slot = JSON.parse(raw) as Slot;
    if (fnv1a(slot.data) !== slot.sum) return null;
    const file = migrate(JSON.parse(slot.data));
    return file ? { ...slot, file } : null;
  } catch { return null; }
}

export function createSaver(backendP: Promise<Backend> = pickBackend()) {
  let seq = 0, timer: ReturnType<typeof setTimeout> | undefined, pending: SaveFile | null = null;
  const keys = ['galeri-slot-a', 'galeri-slot-b'];

  async function load(): Promise<SaveFile | null> {
    const b = await backendP;
    const slots = (await Promise.all(keys.map((k) => b.read(k)))).map(parseSlot).filter((x) => x !== null);
    slots.sort((x, y) => y.seq - x.seq);
    seq = slots[0]?.seq ?? 0;
    return slots[0]?.file ?? null;
  }
  async function writeNow(file: SaveFile): Promise<void> {
    const b = await backendP;
    seq++;
    const data = JSON.stringify(file);
    await b.write(keys[seq % 2], JSON.stringify({ seq, sum: fnv1a(data), at: Date.now(), data } satisfies Slot));
  }
  /** En fazla 2 sn'de bir yaz (saat her saniye ilerlediği için erteleme değil, kısma) */
  function schedule(file: SaveFile): void {
    pending = file;
    if (timer === undefined) timer = setTimeout(flush, 2000);
  }
  function flush(): void {
    clearTimeout(timer);
    timer = undefined;
    if (pending) { const f = pending; pending = null; writeNow(f).catch(() => { /* bir sonraki değişiklikte tekrar denenir */ }); }
  }
  return { load, schedule, flush, writeNow };
}

/* Dışa ve içe aktarma (S22): dosya sağlama taşır; bozuk ya da başka oyunun dosyası alınmaz */
export const exportSave = (file: SaveFile): string => { const data = JSON.stringify(file); return JSON.stringify({ app: 'galeri-sim', sum: fnv1a(data), data }); };
export function importSave(text: string): SaveFile | null {
  try {
    const env = JSON.parse(text) as { app?: string; sum?: string; data?: string };
    if (env.app !== 'galeri-sim' || typeof env.data !== 'string' || fnv1a(env.data) !== env.sum) return null;
    const file = migrate(JSON.parse(env.data));
    return file && Number.isFinite(file.player?.money) && file.cars && file.listings ? file : null;
  } catch { return null; }
}
