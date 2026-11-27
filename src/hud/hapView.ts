/**
 * Pure helpers for the happening card and banners: the clock, the tier pips,
 * which happenings show first, and the one-line result. No DOM, so tests run
 * them without a browser.
 */
import { HAPPENINGS } from '../game/data/quests';

/** At or under this many seconds the card's clock turns urgent. */
export const HAP_URGENT = 10;

/** Seconds as m:ss ("1:05", "0:09"); never negative. */
export function clock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}

/** A title without its exclamation, for use inside a phrase ("Kite Raid!" → "Kite Raid"). */
export function hapTitle(title: string): string {
  return title.replace(/[!?.]+$/, '');
}

/** The end-of-happening line: "Kite Raid — Silver" or "Starfall — over". */
export function resultLine(title: string, tierName: string | null): string {
  return `${hapTitle(title)} — ${tierName ?? 'over'}`;
}

export interface TierPip {
  name: string;
  at: number;
  /** Reached. */
  on: boolean;
  /** The first tier not yet reached. */
  next: boolean;
}

/** One pip per reward tier; `tier` is the best reached (−1 = none). */
export function tierPips(tiers: readonly { name: string; at: number }[], tier: number): TierPip[] {
  return tiers.map((t, i) => ({ name: t.name, at: t.at, on: i <= tier, next: i === tier + 1 }));
}

interface Sortable {
  id: string;
  have: number;
  need: number;
  timeLeft: number;
}

/**
 * Most urgent first: happenings still to be done before finished ones (a shop
 * already visited), then the least time left, then by id so the order is stable.
 * Returns a new array; the input (rpg's cached list) is left alone.
 */
export function urgentFirst<T extends Sortable>(list: readonly T[]): T[] {
  return [...list].sort((a, b) => {
    const da = a.have >= a.need ? 1 : 0;
    const db = b.have >= b.need ? 1 : 0;
    if (da !== db) return da - db;
    if (a.timeLeft !== b.timeLeft) return a.timeLeft - b.timeLeft;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

const OVER = Object.values(HAPPENINGS).map((d) => `${d.title} is over`);

/** The rpg layer's own "X is over." toast, which the HUD's result line replaces. */
export function isHapOverToast(text: string): boolean {
  return OVER.some((p) => text.startsWith(p));
}
