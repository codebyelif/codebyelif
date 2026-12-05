export type Body = 'sedan' | 'hatch' | 'suv' | 'pickup' | 'sport' | 'classic';
export type PartCode = 'o' | 'b' | 'd' | 'h' | '?';
export interface CarOpts { body?: Body; color?: string; seed?: number; dirt?: number; damage?: boolean; price?: string; label?: string }
export function carSVG(o?: CarOpts): string;
export function partDiagram(states?: Record<string, PartCode>): string;
export const BODIES: Record<Body, { label: string }>;
export const COLORS: [string, string][];
export const PARTS: [string, string, number, number, number, number][];
export function rng(seed: number): () => number;
export function shade(hex: string, k: number): string;
