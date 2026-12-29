/**
 * The rules, apart from the page so they can be read (and checked) on their own.
 *
 * The lamplighter has a single point of flame. The card of month n costs n, so only January can be
 * paid for. Playing a month makes the next one free, which is the one way to reach it: the year can
 * only be watched in order.
 */
export const MONTHS = 12;
export const FLAME = 1;

export class Deck {
  /** How many months have been played, always January onwards. */
  played = 0;

  constructor(private readonly store: string, readonly year: number) {
    try {
      const n = Number(localStorage.getItem(store));
      if (Number.isInteger(n) && n > 0 && n <= MONTHS) this.played = n;
    } catch { /* private mode: progress lasts for this page only */ }
  }

  get flame(): number { return this.played === 0 ? FLAME : 0; }
  get done(): boolean { return this.played === MONTHS; }

  /** `m` counts from 0. */
  cost(m: number): number { return m > 0 && m === this.played ? 0 : m + 1; }
  playable(m: number): boolean { return m >= this.played && this.cost(m) <= this.flame; }
  days(m: number): number { return new Date(this.year, m + 1, 0).getDate(); }

  get total(): number { return this.sum(0); }
  /** Days the moth still holds. */
  get left(): number { return this.sum(this.played); }

  play(m: number): void {
    if (!this.playable(m)) throw new Error(`month ${m + 1} is not playable`);
    this.played = m + 1;
    this.save();
  }

  reset(): void { this.played = 0; this.save(); }

  private sum(from: number): number {
    let n = 0;
    for (let m = from; m < MONTHS; m++) n += this.days(m);
    return n;
  }

  private save(): void { try { localStorage.setItem(this.store, String(this.played)); } catch { /* ignore */ } }
}
