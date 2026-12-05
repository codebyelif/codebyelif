export type Body = 'sedan' | 'hatch' | 'suv' | 'pickup' | 'sport' | 'classic';
export type PartCode = 'o' | 'b' | 'd' | 'h' | '?';
export type Era = 'klasik' | 'y2k' | 'modern';
export interface CarOpts { body?: Body; era?: Era; color?: string; seed?: number; dirt?: number; damage?: boolean; price?: string; label?: string; reflect?: boolean }
export const ERAS: Record<Era, { label: string }>;
export function eraOf(year: number): Era;
export function carSVG(o?: CarOpts): string;
export function partDiagram(states?: Record<string, PartCode>): string;
export const BODIES: Record<Body, { label: string }>;
export const COLORS: [string, string][];
export const PARTS: [string, string, number, number, number, number][];
export function rng(seed: number): () => number;
export function shade(hex: string, k: number): string;
