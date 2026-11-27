/**
 * Synthesized Web Audio API Sound Engine for WorkFlow
 * Profile: Gentle Harmonic Marimba-Style Chord Chime + Optional Ambient Focus Soundscape
 */

export type AmbientSoundMode = 'off' | 'drone' | 'rain';

class MarimbaSoundEngine {
  private ctx: AudioContext | null = null;
  private alarmIntervalId: number | null = null;
  private isMuted: boolean = false;
  private ambientNodes: { stop: () => void } | null = null;
  private currentAmbientMode: AmbientSoundMode = 'off';

  private getContext(): AudioContext | null {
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

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (muted) {
      this.stopAlarmLoop();
      this.stopAmbientSound();
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  /**
   * Plays a warm wooden marimba tone with fundamental + 4th harmonic overtone
   */
  private playMarimbaNote(freq: number, startTime: number, duration: number, peakGain = 0.18) {
    const ctx = this.getContext();
    if (!ctx || this.isMuted) return;

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, startTime);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 4, startTime);

    gain1.gain.setValueAtTime(0.001, startTime);
    gain1.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
    gain1.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    gain2.gain.setValueAtTime(0.001, startTime);
    gain2.gain.linearRampToValueAtTime(peakGain * 0.25, startTime + 0.006);
    gain2.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.35);

    osc1.connect(gain1);
    osc2.connect(gain2);
    gain1.connect(ctx.destination);
    gain2.connect(ctx.destination);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration);
    osc2.stop(startTime + duration);
  }

  public playSubStepTick(checked: boolean) {
    const ctx = this.getContext();
    if (!ctx || this.isMuted) return;
    const now = ctx.currentTime;
    if (checked) {
      this.playMarimbaNote(587.33, now, 0.22, 0.12); // D5
      this.playMarimbaNote(880.0, now + 0.05, 0.28, 0.14); // A5
    } else {
      this.playMarimbaNote(440.0, now, 0.18, 0.09); // A4
    }
  }

  public playTaskCompletionChime() {
    const ctx = this.getContext();
    if (!ctx || this.isMuted) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
    notes.forEach((freq, idx) => {
      this.playMarimbaNote(freq, now + idx * 0.065, 0.55, 0.16);
    });
  }

  public playHarmonicAlarmPhrase() {
    const ctx = this.getContext();
    if (!ctx || this.isMuted) return;
    const now = ctx.currentTime;
    const pattern = [
      { freq: 698.46, offset: 0.0, dur: 0.35 },
      { freq: 880.0, offset: 0.14, dur: 0.35 },
      { freq: 1046.5, offset: 0.28, dur: 0.45 },
      { freq: 1318.51, offset: 0.44, dur: 0.65 },
      { freq: 1046.5, offset: 0.72, dur: 0.4 },
      { freq: 1318.51, offset: 0.9, dur: 0.75 },
    ];
    pattern.forEach((n) => {
      this.playMarimbaNote(n.freq, now + n.offset, n.dur, 0.2);
    });
  }

  public startAlarmLoop() {
    this.stopAlarmLoop();
    this.playHarmonicAlarmPhrase();
    this.alarmIntervalId = window.setInterval(() => {
      this.playHarmonicAlarmPhrase();
    }, 2400);
  }

  public stopAlarmLoop() {
    if (this.alarmIntervalId !== null) {
      clearInterval(this.alarmIntervalId);
      this.alarmIntervalId = null;
    }
  }

  /**
   * Optional Web Audio Ambient Focus Soundscape for the Focus Room
   */
  public setAmbientSound(mode: AmbientSoundMode) {
    this.stopAmbientSound();
    this.currentAmbientMode = mode;
    if (mode === 'off' || this.isMuted) return;

    const ctx = this.getContext();
    if (!ctx) return;

    if (mode === 'drone') {
      // Warm binaural focus chord (110Hz + 114Hz + 165Hz)
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const gain = ctx.createGain();
      oscA.type = 'sine';
      oscB.type = 'sine';
      oscA.frequency.setValueAtTime(110, ctx.currentTime);
      oscB.frequency.setValueAtTime(165, ctx.currentTime);
      gain.gain.setValueAtTime(0.035, ctx.currentTime);

      oscA.connect(gain);
      oscB.connect(gain);
      gain.connect(ctx.destination);
      oscA.start();
      oscB.start();

      this.ambientNodes = {
        stop: () => {
          try {
            oscA.stop();
            oscB.stop();
            oscA.disconnect();
            oscB.disconnect();
            gain.disconnect();
          } catch {}
        },
      };
    } else if (mode === 'rain') {
      // Soft filtered pink/brown noise for soothing focus masking
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 0.12;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.25, ctx.currentTime);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();

      this.ambientNodes = {
        stop: () => {
          try {
            noise.stop();
            noise.disconnect();
            filter.disconnect();
            gain.disconnect();
          } catch {}
        },
      };
    }
  }

  public stopAmbientSound() {
    if (this.ambientNodes) {
      this.ambientNodes.stop();
      this.ambientNodes = null;
    }
    this.currentAmbientMode = 'off';
  }

  public getAmbientSoundMode(): AmbientSoundMode {
    return this.currentAmbientMode;
  }
}

export const soundEngine = new MarimbaSoundEngine();
