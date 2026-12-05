import { freshDay, rollQuests } from './progress';
import type { SaveFile } from './types';

/** Eski kayıtları güncel şemaya taşır. Tanımadığı sürümde null döner (kayıt bozuk sayılır). */
export function migrate(raw: unknown): SaveFile | null {
  const f = raw as Record<string, any> | null;
  if (!f || typeof f !== 'object') return null;
  if (f.v === 1) {
    for (const c of Object.values(f.cars ?? {}) as any[]) {
      c.declared = [...c.parts]; c.mechClaim = c.mech; c.tramerClaim = c.tramer;
      c.inspected = c.status !== 'ilan';
    }
    f.upgrades = { park: f.upgrades?.park ?? 3, lift: 1 };
    f.repairs = [];
    f.tax = { pending: 0, evaded: 0, risk: 0 };
    f.audit = null;
    f.v = 2;
  }
  if (f.v === 2) {
    f.upgrades = { acc: 0, sign: 0, ...f.upgrades };
    f.ads = { chests: [], ...f.ads };
    f.today = freshDay(f as SaveFile);
    rollQuests(f as SaveFile);
    f.news = [];
    f.report = null;
    f.tutorial = null; // mevcut oyuncu eğitimi görmez
    f.v = 3;
  }
  return f.v === 3 ? (f as SaveFile) : null;
}
