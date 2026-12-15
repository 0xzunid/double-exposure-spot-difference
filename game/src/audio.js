// Double Exposure — darkroom sounds, synthesised. No audio files.
//
// A soft shutter-click for a guess, a glass chime that climbs with your
// streak when you find one, a dull tap on the glass when you do not, and a
// small arpeggio when a plate is complete. Everything is WebAudio
// oscillators through one gain; M mutes. The context is created lazily on the
// first interaction, as browsers require.

export class DarkroomAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx || typeof AudioContext === 'undefined') return;
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, { at = 0, dur = 0.18, type = 'sine', gain = 0.16, slide = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + at;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    env.gain.setValueAtTime(0, t0);
    env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(env).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  click() { this.tone(1400, { dur: 0.05, type: 'square', gain: 0.05 }); }

  found(streak = 1) {
    // Pentatonic climb: each link in the streak rings a step higher.
    const steps = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
    const base = steps[Math.min(streak - 1, steps.length - 1)];
    this.tone(base, { dur: 0.32, gain: 0.16 });
    this.tone(base * 2, { at: 0.02, dur: 0.22, gain: 0.06 });
    this.tone(base * 1.5, { at: 0.07, dur: 0.26, gain: 0.1 });
  }

  wrong() {
    this.tone(180, { dur: 0.16, type: 'triangle', gain: 0.14, slide: -70 });
    this.tone(96, { dur: 0.2, type: 'sine', gain: 0.12 });
  }

  already() { this.tone(740, { dur: 0.1, gain: 0.08 }); this.tone(740, { at: 0.12, dur: 0.1, gain: 0.08 }); }

  hint() {
    for (let i = 0; i < 4; i++) this.tone(1568 + i * 220, { at: i * 0.06, dur: 0.24, gain: 0.07 });
  }

  cleared() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      this.tone(f, { at: i * 0.11, dur: 0.42, gain: 0.15 }));
    this.tone(1318.51, { at: 0.46, dur: 0.6, gain: 0.13 });
  }

  timeout() {
    this.tone(880, { dur: 0.5, type: 'triangle', gain: 0.14 });
    this.tone(880, { at: 0.55, dur: 0.7, type: 'triangle', gain: 0.14 });
  }

  tick() { this.tone(1180, { dur: 0.04, type: 'square', gain: 0.035 }); }
}
