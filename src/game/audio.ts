// Procedural Web Audio API synthesizer for Quantum's Elite Fleet (distinct weapon signatures + subtle synth ambient pulse)

class QuantumAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientOsc1: OscillatorNode | null = null;
  private ambientOsc2: OscillatorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private volume = 0.65;
  private muted = false;
  private ambientEnabled = true;
  private inActiveCombat = false;
  private highIntensity = false;
  private lastLaserTime = 0;

  public configure(volume: number, muted: boolean, ambientEnabled = true): void {
    this.volume = Math.max(0, Math.min(1, volume));
    this.muted = muted;
    this.ambientEnabled = ambientEnabled;
    if (this.masterGain && this.ctx) {
      const target = this.muted ? 0 : this.volume * 0.55;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.03);
    }
    this.updateAmbientLevel();
  }

  public setCombatState(active: boolean): void {
    this.inActiveCombat = active;
    if (!active) this.highIntensity = false;
    this.updateAmbientLevel();
  }

  public setIntensity(high: boolean): void {
    if (this.highIntensity === high) return;
    this.highIntensity = high;
    if (this.ambientFilter && this.ctx) {
      this.ambientFilter.frequency.setTargetAtTime(high ? 340 : 180, this.ctx.currentTime, 0.45);
    }
    this.updateAmbientLevel();
  }

  private updateAmbientLevel(): void {
    if (!this.ambientGain || !this.ctx) return;
    const base = this.highIntensity ? 0.062 : 0.044;
    const target = !this.muted && this.ambientEnabled && this.inActiveCombat ? base : 0.0001;
    this.ambientGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.35);
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume * 0.55;
      this.masterGain.connect(this.ctx.destination);
      this.createNoiseBuffer();
      this.setupAmbientBed();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.updateAmbientLevel();
  }

  private setupAmbientBed(): void {
    if (!this.ctx || !this.masterGain || this.ambientOsc1) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;
    this.ambientFilter = filter;

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = 0.0001;

    this.ambientOsc1 = this.ctx.createOscillator();
    this.ambientOsc1.type = 'sawtooth';
    this.ambientOsc1.frequency.value = 55; // Deep A1 space drone

    this.ambientOsc2 = this.ctx.createOscillator();
    this.ambientOsc2.type = 'triangle';
    this.ambientOsc2.frequency.value = 82.41; // E2 fifth harmonic

    this.ambientOsc1.connect(filter);
    this.ambientOsc2.connect(filter);
    filter.connect(this.ambientGain);
    this.ambientGain.connect(this.masterGain);

    this.ambientOsc1.start();
    this.ambientOsc2.start();
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const length = Math.floor(this.ctx.sampleRate * 1.2);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private ready(): boolean {
    if (this.muted || this.volume <= 0.001) return false;
    if (!this.ctx) this.unlock();
    if (!this.ctx || !this.masterGain) return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  private playTone(
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    duration: number,
    gainPeak: number,
    delay = 0
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.014, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(
    duration: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    gainPeak: number,
    delay = 0
  ): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freqStart, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    filter.Q.value = 2.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + duration + 0.03);
  }

  public playUiClick(): void {
    if (!this.ready()) return;
    this.playTone('triangle', 680, 960, 0.055, 0.16);
  }

  public playStanceShift(): void {
    if (!this.ready()) return;
    this.playTone('sine', 380, 640, 0.09, 0.18);
    this.playTone('triangle', 580, 880, 0.11, 0.15, 0.04);
  }

  public playMove(): void {
    if (!this.ready()) return;
    this.playTone('sine', 340, 440, 0.042, 0.13);
  }

  public playRotate(): void {
    if (!this.ready()) return;
    this.playTone('triangle', 460, 760, 0.07, 0.16);
  }

  public playSlam(perfect = false): void {
    if (!this.ready()) return;
    this.playTone('sine', perfect ? 210 : 165, 38, perfect ? 0.34 : 0.24, perfect ? 0.5 : 0.42);
    this.playTone('triangle', 320, 88, 0.14, 0.22);
    this.playNoise(0.2, 'lowpass', 1100, 140, 0.3);
    if (perfect) {
      this.playTone('triangle', 660, 1320, 0.22, 0.22, 0.04);
    }
  }

  public playDeploy(): void {
    if (!this.ready()) return;
    this.playTone('sawtooth', 220, 640, 0.16, 0.14);
    this.playTone('sine', 440, 880, 0.18, 0.18, 0.05);
  }

  public playShipMove(): void {
    if (!this.ready()) return;
    this.playTone('sine', 310, 520, 0.11, 0.14);
    this.playNoise(0.09, 'bandpass', 1200, 2200, 0.08);
  }

  public playWeapon(weapon: 'pulse' | 'railgun' | 'mortar' | 'cryo' | 'heavy'): void {
    if (!this.ready() || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastLaserTime < 0.048) return;
    this.lastLaserTime = now;

    if (weapon === 'railgun') {
      this.playTone('sawtooth', 1240, 180, 0.19, 0.2);
      this.playNoise(0.14, 'highpass', 1800, 420, 0.18);
    } else if (weapon === 'mortar') {
      this.playTone('sine', 240, 72, 0.18, 0.22);
      this.playNoise(0.12, 'bandpass', 640, 220, 0.14);
    } else if (weapon === 'cryo') {
      this.playTone('triangle', 1420, 620, 0.13, 0.15);
      this.playTone('sine', 880, 1320, 0.1, 0.1, 0.03);
    } else if (weapon === 'heavy') {
      this.playTone('sawtooth', 620, 115, 0.18, 0.2);
      this.playTone('sine', 220, 75, 0.2, 0.18);
    } else {
      this.playTone('square', 1020, 340, 0.075, 0.095);
    }
  }

  public playLaser(heavy = false): void {
    this.playWeapon(heavy ? 'heavy' : 'pulse');
  }

  public playStasis(): void {
    if (!this.ready()) return;
    this.playTone('sine', 1200, 280, 0.45, 0.22);
    this.playTone('triangle', 640, 960, 0.36, 0.16, 0.06);
    this.playNoise(0.35, 'bandpass', 2600, 800, 0.14);
  }

  public playBarrier(): void {
    if (!this.ready()) return;
    this.playTone('triangle', 260, 520, 0.22, 0.22);
    this.playTone('sine', 520, 1040, 0.26, 0.18, 0.06);
  }

  public playSonar(): void {
    if (!this.ready()) return;
    this.playTone('sine', 960, 1480, 0.22, 0.2);
    this.playTone('sine', 1480, 1180, 0.42, 0.14, 0.16);
  }

  public playStrike(hit: boolean): void {
    if (!this.ready()) return;
    this.playTone('sawtooth', 880, 110, 0.22, 0.22);
    if (hit) {
      this.playTone('sine', 150, 36, 0.42, 0.48, 0.06);
      this.playNoise(0.38, 'lowpass', 1400, 110, 0.36, 0.05);
      this.playTone('triangle', 520, 1040, 0.18, 0.18, 0.12);
    } else {
      this.playNoise(0.24, 'bandpass', 720, 200, 0.2, 0.06);
    }
  }

  public playBarrage(): void {
    if (!this.ready()) return;
    for (let i = 0; i < 4; i++) {
      this.playTone('sine', 190 - i * 18, 42, 0.28, 0.32, i * 0.07);
      this.playNoise(0.24, 'lowpass', 1200, 160, 0.26, i * 0.07);
    }
  }

  public playOverdrive(): void {
    if (!this.ready()) return;
    this.playTone('triangle', 260, 780, 0.28, 0.24);
    this.playTone('sine', 520, 1240, 0.36, 0.22, 0.07);
    this.playTone('sine', 780, 1560, 0.38, 0.16, 0.14);
  }

  public playAsteroidShatter(): void {
    if (!this.ready()) return;
    this.playTone('sine', 130, 38, 0.32, 0.38);
    this.playNoise(0.32, 'bandpass', 1600, 260, 0.34);
    this.playTone('triangle', 640, 960, 0.14, 0.15, 0.05);
  }

  public playBeaconCollect(): void {
    if (!this.ready()) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.playTone('triangle', freq, freq * 1.02, 0.15, 0.2, i * 0.055);
    });
  }

  public playLineClear(combo: number): void {
    if (!this.ready()) return;
    const base = 392 * Math.pow(1.06, Math.min(combo, 10));
    [1, 1.25, 1.5, 2].forEach((mult, i) => {
      this.playTone('triangle', base * mult, base * mult * 1.03, 0.22, 0.22, i * 0.06);
    });
    this.playTone('sine', 150, 48, 0.35, 0.32);
  }

  public playBossKlaxon(): void {
    if (!this.ready()) return;
    this.playTone('sawtooth', 180, 110, 0.34, 0.28);
    this.playTone('sawtooth', 180, 110, 0.34, 0.28, 0.38);
  }

  public playWarning(): void {
    if (!this.ready()) return;
    this.playTone('sawtooth', 420, 310, 0.16, 0.16);
    this.playTone('sawtooth', 420, 310, 0.16, 0.16, 0.2);
  }

  public playThreatLock(): void {
    if (!this.ready()) return;
    this.playTone('square', 880, 1180, 0.08, 0.12);
    this.playTone('square', 1180, 880, 0.09, 0.1, 0.1);
  }

  public playCounterBlock(): void {
    if (!this.ready()) return;
    this.playTone('triangle', 520, 1280, 0.2, 0.22);
    this.playTone('sine', 780, 1560, 0.24, 0.18, 0.05);
  }

  public playMineDetonate(): void {
    if (!this.ready()) return;
    this.playTone('sine', 160, 34, 0.42, 0.48);
    this.playTone('sawtooth', 320, 62, 0.28, 0.24, 0.03);
    this.playNoise(0.38, 'lowpass', 1500, 120, 0.36);
  }

  public playBriefingOpen(): void {
    if (!this.ready()) return;
    this.playTone('sine', 420, 680, 0.14, 0.15);
    this.playTone('triangle', 680, 920, 0.16, 0.13, 0.06);
  }

  public playNovaActivate(): void {
    if (!this.ready()) return;
    this.playTone('sine', 140, 28, 0.72, 0.55);
    this.playTone('sawtooth', 260, 72, 0.52, 0.28, 0.03);
    this.playNoise(0.55, 'lowpass', 2400, 140, 0.4, 0.02);
    const chord = [440, 554.37, 659.25, 880, 1318.5];
    chord.forEach((f, idx) => {
      this.playTone('triangle', f, f * 1.04, 0.58, 0.2, 0.08 + idx * 0.045);
    });
  }

  public playWarshipSunk(): void {
    if (!this.ready()) return;
    this.playTone('sine', 120, 32, 0.55, 0.46);
    this.playNoise(0.45, 'lowpass', 1400, 120, 0.36);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playTone('triangle', f, f * 1.01, 0.24, 0.2, 0.1 + i * 0.055);
    });
  }

  public playCoreDamage(): void {
    if (!this.ready()) return;
    this.playTone('sawtooth', 160, 52, 0.36, 0.42);
    this.playNoise(0.3, 'lowpass', 850, 120, 0.34);
  }

  public playVictory(): void {
    if (!this.ready()) return;
    const chord = [440, 554.37, 659.25, 880, 1108.73];
    chord.forEach((f, idx) => {
      this.playTone('triangle', f, f * 1.01, 0.42, 0.22, idx * 0.08);
    });
  }

  public playDefeat(): void {
    if (!this.ready()) return;
    const notes = [330, 293.66, 246.94, 185];
    notes.forEach((f, idx) => {
      this.playTone('sawtooth', f, f * 0.94, 0.34, 0.2, idx * 0.11);
    });
  }
}

export const quantumAudio = new QuantumAudioEngine();
