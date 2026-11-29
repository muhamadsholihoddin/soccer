class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxEnabled = true;
  private musicEnabled = true;
  private masterVolume = 0.7;
  private musicInterval: number | null = null;
  private musicStep = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setConfig(sfx: boolean, music: boolean, volume: number) {
    this.sfxEnabled = sfx;
    this.musicEnabled = music;
    this.masterVolume = Math.max(0, Math.min(1, volume));
    if (!music) {
      this.stopIntroMusic();
    }
  }

  public unlock() {
    this.ensureContext();
  }

  public playUiClick() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.055);
    gain.gain.setValueAtTime(0.12 * this.masterVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playUiConfirm() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.045);
      gain.gain.setValueAtTime(0.11 * this.masterVolume, now + i * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.17);
    });
  }

  public playKick(power = 0.6) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const startFreq = 130 + power * 60;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.14);

    gain.gain.setValueAtTime((0.28 + power * 0.22) * this.masterVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);

    // Leather thump burst
    const bufferSize = Math.floor(ctx.sampleRate * 0.045);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 360 + power * 240;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.2 * this.masterVolume, now);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
  }

  public playWhistle(kind: 'short' | 'double' | 'fulltime' = 'short') {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const triggerBlast = (offset: number, dur: number) => {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(2820, now + offset);
      osc2.frequency.setValueAtTime(2940, now + offset);

      lfo.frequency.value = 38;
      lfoGain.gain.value = 95;
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);

      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.16 * this.masterVolume, now + offset + 0.02);
      gain.gain.setValueAtTime(0.15 * this.masterVolume, now + offset + dur - 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      lfo.start(now + offset);
      osc1.start(now + offset);
      osc2.start(now + offset);
      lfo.stop(now + offset + dur + 0.02);
      osc1.stop(now + offset + dur + 0.02);
      osc2.stop(now + offset + dur + 0.02);
    };

    if (kind === 'short') {
      triggerBlast(0, 0.22);
    } else if (kind === 'double') {
      triggerBlast(0, 0.16);
      triggerBlast(0.24, 0.22);
    } else {
      triggerBlast(0, 0.16);
      triggerBlast(0.24, 0.16);
      triggerBlast(0.48, 0.45);
    }
  }

  public playCrowdCheer(intensity: 'mild' | 'goal' = 'mild') {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = intensity === 'goal' ? 2.1 : 0.9;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.12) * 0.4;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(intensity === 'goal' ? 780 : 620, now);
    filter.Q.value = 0.85;

    const gain = ctx.createGain();
    const peak = (intensity === 'goal' ? 0.38 : 0.18) * this.masterVolume;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  public playSuccessFanfare() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);
      gain.gain.setValueAtTime(0.14 * this.masterVolume, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.36);
    });
  }

  public playErrorCue() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.linearRampToValueAtTime(140, now + 0.22);
    gain.gain.setValueAtTime(0.1 * this.masterVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public startIntroMusic() {
    if (!this.musicEnabled || this.musicInterval !== null) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Uplifting PS3-era stadium broadcast synth progression (C - G - Am - F)
    const chords = [
      [261.63, 329.63, 392.0],
      [196.0, 246.94, 392.0],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 349.23],
    ];
    const bassNotes = [130.81, 98.0, 110.0, 87.31];

    const playBeat = () => {
      if (!this.musicEnabled) return;
      const c = this.ensureContext();
      if (!c || c.state !== 'running') return;
      const now = c.currentTime;
      const bar = Math.floor(this.musicStep / 4) % chords.length;
      const beatInBar = this.musicStep % 4;
      const chord = chords[bar];

      if (beatInBar === 0) {
        chord.forEach((f) => {
          const osc = c.createOscillator();
          const gain = c.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, now);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.032 * this.masterVolume, now + 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
          osc.connect(gain);
          gain.connect(c.destination);
          osc.start(now);
          osc.stop(now + 1.5);
        });
      }

      // Driving pulse bass
      const bass = c.createOscillator();
      const bGain = c.createGain();
      bass.type = 'sine';
      bass.frequency.setValueAtTime(bassNotes[bar], now);
      bGain.gain.setValueAtTime(0.05 * this.masterVolume, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      bass.connect(bGain);
      bGain.connect(c.destination);
      bass.start(now);
      bass.stop(now + 0.35);

      // Arpeggio accent
      const arpFreq = chord[beatInBar % chord.length] * 2;
      const arp = c.createOscillator();
      const aGain = c.createGain();
      arp.type = 'sine';
      arp.frequency.setValueAtTime(arpFreq, now);
      aGain.gain.setValueAtTime(0.022 * this.masterVolume, now);
      aGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      arp.connect(aGain);
      aGain.connect(c.destination);
      arp.start(now);
      arp.stop(now + 0.25);

      this.musicStep++;
    };

    playBeat();
    this.musicInterval = window.setInterval(playBeat, 380);
  }

  public stopIntroMusic() {
    if (this.musicInterval !== null) {
      window.clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }
}

export const soundEngine = new SoundEngine();
