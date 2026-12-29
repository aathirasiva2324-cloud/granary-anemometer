/**
 * Procedural Web Audio API sound effects and granary ventilation ambience.
 * Zero external audio dependencies; unlocks cleanly on first user interaction.
 */
const AUDIO_PREFS_KEY = 'g0535_audio_prefs';

function loadPrefs() {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(AUDIO_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          muted: Boolean(parsed.muted),
          volume: typeof parsed.volume === 'number' ? Math.min(1, Math.max(0, parsed.volume)) : 0.5,
        };
      }
    }
  } catch {
    // Ignore storage errors
  }
  return { muted: false, volume: 0.5 };
}

function savePrefs(prefs) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(prefs));
    }
  } catch {
    // Ignore storage errors
  }
}

export class SoundEngine {
  constructor() {
    const prefs = loadPrefs();
    this.muted = prefs.muted;
    this.volume = prefs.volume;
    this.ctx = null;
    this.masterGain = null;
    this.ambienceNode = null;
    this.ambienceGain = null;
  }

  /** Unlock/create AudioContext on user gesture. */
  unlock() {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    savePrefs({ muted: this.muted, volume: this.volume });
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setVolume(vol) {
    this.volume = Math.min(1, Math.max(0, Number(vol) || 0));
    savePrefs({ muted: this.muted, volume: this.volume });
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  /** Start subtle low-frequency granary airflow ambience. */
  startAmbience() {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.ambienceNode) return;

    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.2;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.08;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start();

    this.ambienceNode = noise;
    this.ambienceGain = gain;
  }

  _playTone({ freq, endFreq = freq, duration = 0.12, type = 'triangle', gain = 0.18, delay = 0 }) {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gain, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playJump() {
    this._playTone({ freq: 190, endFreq: 340, duration: 0.11, type: 'sine', gain: 0.14 });
  }

  playRotate() {
    this._playTone({ freq: 440, endFreq: 280, duration: 0.06, type: 'square', gain: 0.08 });
  }

  playExactMatch() {
    this._playTone({ freq: 523.25, duration: 0.12, type: 'triangle', gain: 0.18, delay: 0 });
    this._playTone({ freq: 659.25, duration: 0.18, type: 'triangle', gain: 0.2, delay: 0.08 });
  }

  /** Distinct chime played whenever a tower's wind speed is corrected to its target. */
  playWindCorrected() {
    this._playTone({ freq: 523.25, duration: 0.11, type: 'triangle', gain: 0.18, delay: 0 });
    this._playTone({ freq: 659.25, duration: 0.12, type: 'triangle', gain: 0.18, delay: 0.07 });
    this._playTone({ freq: 783.99, duration: 0.2, type: 'sine', gain: 0.22, delay: 0.14 });
  }

  /** Pneumatic latch chime when the sector exit door unlocks and slides open. */
  playDoorOpen() {
    this._playTone({ freq: 240, endFreq: 480, duration: 0.18, type: 'sine', gain: 0.18, delay: 0 });
    this._playTone({ freq: 783.99, duration: 0.22, type: 'triangle', gain: 0.18, delay: 0.12 });
  }

  playHazardHit() {
    this._playTone({ freq: 150, endFreq: 72, duration: 0.22, type: 'sawtooth', gain: 0.2 });
  }

  playVictory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      this._playTone({ freq, duration: 0.22, type: 'triangle', gain: 0.18, delay: i * 0.09 });
    });
  }

  playGameOver() {
    [330, 277.18, 220].forEach((freq, i) => {
      this._playTone({ freq, duration: 0.24, type: 'sawtooth', gain: 0.14, delay: i * 0.12 });
    });
  }
}
