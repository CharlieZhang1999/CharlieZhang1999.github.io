/** A tiny music box that plays Silent Night (Gruber, 1818) with synthesized bell tones. */
const TUNE = 'G43A41G42E46 G43A41G42E46 D54D52B46 C54C52G46 A44A42C53B41A42 G43A41G42E46 A44A42C53B41A42 G43A41G42E46 D54D52F53D51B42 C56E56 C52G42E42G43F41D42 C4c'
  .match(/[A-G]\d[0-9c]/g)!
  .map(n => ({ note: n[0], octave: +n[1], beats: parseInt(n[2], 16) }));
const BARS = 'CCCCGGCCFFCCFFCCGGCCCGCC';
const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const CHORD: Record<string, number[]> = { C: [48, 55, 64], G: [43, 55, 62], F: [41, 57, 60] };
const STEP = 0.2;

export class MusicBox {
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private due = 0;
  private timer = 0;
  playing = false;

  get supported(): boolean { return 'AudioContext' in window || 'webkitAudioContext' in window; }

  toggle(): boolean { this.playing ? this.pause() : this.play(); return this.playing; }

  play(): void {
    if (!this.supported) return;
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      this.out = this.ctx.createGain();
      this.out.gain.value = 0.7;
      this.out.connect(this.ctx.destination);
      this.due = this.ctx.currentTime + 0.8;
    }
    this.playing = true;
    void this.ctx.resume();
    this.schedule();
    clearInterval(this.timer);
    this.timer = window.setInterval(() => this.schedule(), 1000);
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  pause(): void {
    this.playing = false;
    clearInterval(this.timer);
    void this.ctx?.suspend();
  }

  private onVisibility = () => {
    if (!this.ctx || !this.playing) return;
    document.hidden ? void this.ctx.suspend() : void this.ctx.resume();
  };

  private schedule(): void {
    const ctx = this.ctx!;
    if (!this.playing || this.due - ctx.currentTime > 4) return;
    let t = this.due;
    for (const { note, octave, beats } of TUNE) { this.ding(SEMI[note] + 12 * (octave + 2), t, 0.16); t += beats * STEP; }
    [...BARS].forEach((c, b) => CHORD[c].forEach((m, j) => this.ding(m + 12, this.due + (b * 6 + j * 2) * STEP, 0.05)));
    this.due = t + 1.5;
  }

  private ding(midi: number, when: number, vol: number): void {
    const ctx = this.ctx!;
    for (const [mult, v] of [[1, 1], [3, 0.18], [5.4, 0.06]] as const) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 440 * 2 ** ((midi - 69) / 12) * mult;
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(vol * v, when + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 2.4 / mult);
      o.connect(g).connect(this.out);
      o.start(when);
      o.stop(when + 2.5 / mult);
    }
  }
}
