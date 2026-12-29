/** Short synthesized bells: each month rings one step higher on a pentatonic scale. */
const NOTES = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];

export class Chimes {
  private ctx: AudioContext | null = null;

  /** Call from a tap: browsers only allow sound after one. */
  wake(): void {
    if (!('AudioContext' in window)) return;
    this.ctx ??= new AudioContext();
    void this.ctx.resume();
  }

  cast(m: number): void { this.wake(); this.bell(NOTES[m] - 12, 0, .1); }
  hit(m: number): void { this.bell(NOTES[m], 0, .16); this.bell(NOTES[m] + 7, .09, .08); }
  finale(): void { NOTES.forEach((n, i) => this.bell(n, .5 + i * .13, .1)); }
  close(): void { void this.ctx?.close(); this.ctx = null; }

  private bell(midi: number, delay: number, vol: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    for (const [mult, v] of [[1, 1], [2.76, .25]] as const) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 440 * 2 ** ((midi - 69) / 12) * mult;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol * v, t + .008);
      g.gain.exponentialRampToValueAtTime(.0001, t + 1.6 / mult);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 1.7 / mult);
    }
  }
}
