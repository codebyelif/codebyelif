import { useEffect, useMemo, useRef } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { COLORS, PARTS, carSVG, eraOf, partDiagram } from '../../../design/car.js';
import { COLOR_NAMES, PERSONAS, TAVAN, carTitle, modelById } from '../../engine/catalog';
import { fmtNum } from '../../engine/core';
import { KM_NORM, appeal, kmPerYear, shownParts, shownTramer } from '../../engine/market';
import type { Car, Persona, SaveFile } from '../../engine/types';
import { useStore } from '../../store';

/** SATILIK kartı için kısa fiyat: 485.000 · 1,2 M */
export const shortTL = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} M` : fmtNum(n));

export function CarArt({ car, price }: { car: Car; price?: number }) {
  const html = useMemo(
    // Vitrin (fiyat tabelalı) asfaltta durur; kartlarda showroom zemini ve yansıma
    () => carSVG({ body: modelById(car.modelId).body, era: eraOf(car.year), reflect: !price, color: COLORS[car.color][1], seed: car.seed, price: price ? shortTL(price) : undefined, label: `${carTitle(car.modelId)}, ${car.year}, ${COLOR_NAMES[car.color]}` }),
    [car.id, car.color, price]
  );
  return <div class="art" dangerouslySetInnerHTML={{ __html: html }} />;
}

export function Plate({ text }: { text: string }) {
  return <span class="plate"><b>TR</b><span>{text}</span></span>;
}

/** Yıllık km yorumu: 17 bin normal */
export function kmNote(s: SaveFile, c: Car): { per: number; label: string; tone?: 'up' | 'down' } {
  const per = kmPerYear(s, c);
  return per > KM_NORM * 1.5 ? { per, label: 'yüksek', tone: 'down' } : per < KM_NORM * 0.6 ? { per, label: 'az kullanılmış', tone: 'up' } : { per, label: 'normal' };
}
export const appealLabel = (s: SaveFile, c: Car) => { const a = appeal(s, c); return a >= 1.1 ? 'Yüksek' : a >= 0.85 ? 'Orta' : 'Düşük'; };
export const vitrinDays = (s: SaveFile, c: Car) => (c.status === 'vitrin' && c.listedDay !== undefined ? s.player.day - c.listedDay : null);

/** Oyuncunun bildiği parça durumu: ekspertiz yoksa satıcının beyanı. Belgelerden gelenler (sahip, servis, km) her zaman görünür. */
export function PartBadges({ car }: { car: Car }) {
  const game = useStore((s) => s.game)!;
  const parts = shownParts(car), tramer = shownTramer(car), km = kmNote(game, car);
  const b = parts.filter((p) => p === 'b').length, d = parts.filter((p) => p === 'd').length, h = parts.filter((p) => p === 'h').length;
  return (
    <div class="car-card__row">
      {!b && !d && !h && <span class="badge">Hatasız</span>}
      {b > 0 && <span class="badge badge--b">{b} boyalı</span>}
      {d > 0 && <span class="badge badge--d">{d} değişen</span>}
      {h > 0 && <span class="badge badge--rare">{h} hasarlı</span>}
      {parts[TAVAN] === 'd' && <span class="badge badge--d">Tavan değişen</span>}
      <span class="badge">{tramer ? `Tramer ${fmtNum(tramer)} TL` : 'Tramer yok'}</span>
      {car.owners === 1 && <span class="badge badge--ok">Tek sahibinden</span>}
      {car.service && <span class="badge">Servis bakımlı</span>}
      {km.tone === 'down' && <span class="badge badge--rare">Yüksek km</span>}
      {car.status === 'ilan' && <span class={`badge${car.inspected ? ' badge--ok' : ''}`}>{car.inspected ? 'Ekspertizli' : 'Satıcı beyanı'}</span>}
    </div>
  );
}

/** Ekspertiz şeması: incelenmemiş parçalar "?" */
export function PartsMap({ car }: { car: Car }) {
  const key = car.inspected ? car.parts.join('') : '?';
  const html = useMemo(() => partDiagram(Object.fromEntries(PARTS.map(([k], i) => [k, car.inspected ? car.parts[i] : '?']))), [key]);
  return (
    <div class="parts">
      <div class="parts__map" dangerouslySetInnerHTML={{ __html: html }} />
      <div class="legend">
        <span><i class="lg-o" />Orijinal</span><span><i class="lg-b">B</i>Boyalı</span><span><i class="lg-d">D</i>Değişen</span>
        <span><i class="lg-h">H</i>Hasarlı</span>{!car.inspected && <span><i class="lg-q">?</i>Bilinmiyor</span>}
      </div>
    </div>
  );
}

export const personaLabel = (p: Persona) => PERSONAS[p].label;
export const carMeta = (c: Car) => `${c.year} · ${fmtNum(c.km)} km · ${c.fuel} · ${c.gear}`;

export function Stat({ label, value, max = 100, tone, text }: { label: string; value: number; max?: number; tone?: 'warn' | 'bad'; text?: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div class={`stat${tone ? ' stat--' + tone : ''}`} role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
      <span>{label}</span><div class="stat__track"><div class="stat__fill" style={{ width: pct + '%' }} /></div><span class="num">{text ?? value}</span>
    </div>
  );
}

export function AdButton({ title, reward, left, cap, onClick }: { title: string; reward: string; left: number; cap: number; onClick: () => void }) {
  const off = left <= 0;
  return (
    <button class="ad" disabled={off} onClick={onClick} aria-label={`Reklam izle: ${title}, ${reward}, ${left} hak kaldı`}>
      <span class="ad__play"><svg width="20" height="20" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg></span>
      <span>{title}<span class="ad__reward">{off ? 'Bugünlük hak bitti' : reward}</span></span>
      <span class="ad__left">{left}/{cap} hak</span>
    </button>
  );
}

/** Alttan açılan pencere: Esc ve dış tık kapatır, odak içeride başlar */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('button, input')?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', key);
    return () => { removeEventListener('keydown', key); back?.focus?.(); };
  }, []);
  return (
    <div class="scrim" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div class="modal sheet" role="dialog" aria-modal="true" aria-label={title} ref={ref}>{children}</div>
    </div>
  );
}

export function Icon({ name }: { name: 'home' | 'search' | 'wrench' | 'chart' | 'gift' | 'gear' }) {
  const d = {
    home: 'M3 10l9-6 9 6v10H3zM9 20v-6h6v6',
    search: 'M11 5a6 6 0 1 0 0 12a6 6 0 1 0 0-12M16 16l5 5',
    wrench: 'M15 4a5 5 0 0 0-4.6 6.9L4 17.3 6.7 20l6.4-6.4A5 5 0 0 0 20 9l-3 1-2-2 1-3z',
    chart: 'M5 20v-7M11 20V6M17 20v-10M3 20h18',
    gift: 'M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7C10 3 6 3 6 5.5S10 7 12 7c2 0 6-.5 6-1.5S14 3 12 7',
    gear: 'M19.0,10.3L21.9,10.7L21.9,13.3L19.0,13.7L18.2,15.7L19.9,18.1L18.1,19.9L15.7,18.2L13.7,19.0L13.3,21.9L10.7,21.9L10.3,19.0L8.3,18.2L5.9,19.9L4.1,18.1L5.8,15.7L5.0,13.7L2.1,13.3L2.1,10.7L5.0,10.3L5.8,8.3L4.1,5.9L5.9,4.1L8.3,5.8L10.3,5.0L10.7,2.1L13.3,2.1L13.7,5.0L15.7,5.8L18.1,4.1L19.9,5.9L18.2,8.3ZM12,9a3,3 0 1 0 0,6a3,3 0 1 0 0-6'
  }[name];
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
}
