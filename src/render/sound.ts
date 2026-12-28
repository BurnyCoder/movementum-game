/** Generated sound with the Web Audio API (https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API): wind that follows speed, and short tones for events. */
export class Sound {
  private ctx: AudioContext | null = null; private wind: GainNode | null = null; private filter: BiquadFilterNode | null = null; private out: GainNode | null = null; private hushed = false;
  /** Browsers only allow sound after a click, and a few have none at all: the game then stays silent. */
  wake(): void {
    if (this.ctx) { if (!this.hushed) void this.ctx.resume(); return; }
    if (typeof AudioContext === 'undefined') return;
    const c = (this.ctx = new AudioContext()), noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = noise; src.loop = true;
    this.out = c.createGain(); this.wind = c.createGain(); this.wind.gain.value = 0;
    this.filter = c.createBiquadFilter(); this.filter.type = 'bandpass'; this.filter.Q.value = 0.6;
    src.connect(this.filter).connect(this.wind).connect(this.out).connect(c.destination); src.start();
    if (this.hushed) void c.suspend();
  }
  /** Be silent, or go on. For the menu and a hidden tab, where no picture is drawn that could turn the wind down. The wind starts again from nothing. */
  hush(on: boolean): void {
    if (on === this.hushed) return;
    this.hushed = on;
    if (on && this.wind) this.wind.gain.value = 0;
    void (on ? this.ctx?.suspend() : this.ctx?.resume());
  }
  set(volume: number, speed: number): void {
    if (!this.ctx || !this.wind || !this.filter || !this.out) return;
    const t = this.ctx.currentTime, x = Math.min(1, speed / 70);
    this.out.gain.setTargetAtTime(volume, t, 0.05); this.wind.gain.setTargetAtTime(x * x * 0.5, t, 0.08); this.filter.frequency.setTargetAtTime(250 + 1500 * x, t, 0.1);
  }
  tone(from: number, to: number, seconds: number, loud: number, type: OscillatorType = 'sine'): void {
    if (!this.ctx || !this.out) return;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + seconds);
    g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + seconds);
  }
  /** Events of the simulation that can be heard. */
  play(events: { name: string }[], impact: number): void {
    for (const { name } of events) {
      if (name === 'jump') this.tone(220, 380, 0.09, 0.12, 'triangle');
      else if (name === 'land' && impact > 3) this.tone(130, 45, 0.12, Math.min(0.35, impact / 60));
      else if (name === 'boom') this.tone(170, 28, 0.42, 0.5, 'sawtooth');
      else if (name.startsWith('throw:')) this.tone(620, 210, 0.11, 0.1, 'square');
      else if (name === 'enter:checkpoint') this.tone(660, 990, 0.2, 0.2);
      else if (name === 'enter:goal') this.tone(523, 1046, 0.45, 0.25);
      else if (name === 'enter:bouncy') this.tone(240, 760, 0.18, 0.2);
      else if (name === 'place') this.tone(900, 260, 0.16, 0.14);
    }
  }
}
