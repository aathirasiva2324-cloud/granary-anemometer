/**
 * Procedural Web Audio API music, ambience, and sound effects engine.
 * Zero external audio file dependencies (no broken asset paths);
 * unlocks cleanly on the user's first interaction to satisfy browser autoplay rules.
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
          volume: typeof parsed.volume === 'number' ? Math.min(1, Math.max(0, parsed.volume)) : 0.65,
        };
      }
    }
  } catch {
    // Ignore storage errors
  }
  return { muted: false, volume: 0.65 };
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
    this.musicTimer = null;
    this.musicStep = 0;
    this.isMusicPlaying = false;
    this._unlockBound = false;
  }

  /**
   * Unlock/create AudioContext on user gesture.
   * @returns {Promise<boolean>} True if AudioContext is running.
   */
  async unlock() {
    if (typeof window === 'undefined') return false;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        return false;
      }
    }
    return this.ctx.state === 'running';
  }

  /**
   * Bind synchronous user-gesture listeners so Web Audio unlocks and starts
   * background music on the very first keypress or pointer click.
   */
  bindAutoUnlock() {
    if (typeof window === 'undefined' || this._unlockBound) return;
    this._unlockBound = true;

    const onGesture = async () => {
      const running = await this.unlock();
      if (running) {
        this.startAmbience();
        this.startMusic();
        window.removeEventListener('pointerdown', onGesture);
        window.removeEventListener('keydown', onGesture);
      }
    };

    window.addEventListener('pointerdown', onGesture, { passive: true });
    window.addEventListener('keydown', onGesture, { passive: true });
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

  /** Start subtle granary airflow ambience. */
  startAmbience() {
    if (!this.ctx || !this.masterGain || this.ambienceNode) return;

    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.4;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.06;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start();

    this.ambienceNode = noise;
    this.ambienceGain = gain;
  }

  /** Start gentle procedural industrial background music loop. */
  startMusic() {
    if (typeof window === 'undefined' || !this.ctx || !this.masterGain || this.isMusicPlaying) return;
    this.isMusicPlaying = true;

    // D minor / Dorian industrial ostinato (audible on laptop & desktop speakers)
    const bassPattern = [146.83, 146.83, 174.61, 164.81, 130.81, 130.81, 164.81, 196.0];
    const leadPattern = [293.66, 349.23, 440.0, 392.0, 329.63, 392.0, 523.25, 440.0];

    const tick = () => {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;

      const idx = this.musicStep % bassPattern.length;
      const bassFreq = bassPattern[idx];
      const leadFreq = leadPattern[idx];

      // Warm bass pulse
      this._scheduleOsc({
        freq: bassFreq,
        duration: 0.36,
        type: 'triangle',
        gain: 0.14,
        delay: 0,
      });

      // Soft melodic chime every other step
      if (this.musicStep % 2 === 0) {
        this._scheduleOsc({
          freq: leadFreq,
          duration: 0.28,
          type: 'sine',
          gain: 0.09,
          delay: 0.02,
        });
      }

      this.musicStep = (this.musicStep + 1) % 16;
    };

    tick();
    this.musicTimer = window.setInterval(tick, 420);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.isMusicPlaying = false;
  }

  _scheduleOsc({ freq, endFreq = freq, duration = 0.12, type = 'triangle', gain = 0.22, delay = 0 }) {
    if (!this.ctx || !this.masterGain || this.muted) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    const attack = Math.min(0.012, duration * 0.25);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gain, now + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _playTone(opts) {
    if (this.muted) return;
    if (!this.ctx || this.ctx.state !== 'running') {
      this.unlock().then((running) => {
        if (running) this._scheduleOsc(opts);
      });
      return;
    }
    this._scheduleOsc(opts);
  }

  playClick() {
    this._playTone({ freq: 660, endFreq: 880, duration: 0.055, type: 'sine', gain: 0.2 });
  }

  playJump() {
    this._playTone({ freq: 210, endFreq: 420, duration: 0.12, type: 'sine', gain: 0.22 });
  }

  playRotate() {
    this._playTone({ freq: 480, endFreq: 310, duration: 0.07, type: 'square', gain: 0.14 });
  }

  playExactMatch() {
    this._playTone({ freq: 523.25, duration: 0.12, type: 'triangle', gain: 0.24, delay: 0 });
    this._playTone({ freq: 659.25, duration: 0.18, type: 'triangle', gain: 0.26, delay: 0.08 });
  }

  /** Distinct chime played whenever a tower's wind speed is corrected to its target. */
  playWindCorrected() {
    this._playTone({ freq: 523.25, duration: 0.12, type: 'triangle', gain: 0.24, delay: 0 });
    this._playTone({ freq: 659.25, duration: 0.13, type: 'triangle', gain: 0.24, delay: 0.07 });
    this._playTone({ freq: 783.99, duration: 0.22, type: 'sine', gain: 0.28, delay: 0.14 });
  }

  /** Pneumatic latch chime when the sector exit door unlocks and slides open. */
  playDoorOpen() {
    this._playTone({ freq: 260, endFreq: 520, duration: 0.18, type: 'sine', gain: 0.24, delay: 0 });
    this._playTone({ freq: 783.99, duration: 0.24, type: 'triangle', gain: 0.24, delay: 0.12 });
  }

  playHazardHit() {
    this._playTone({ freq: 165, endFreq: 75, duration: 0.24, type: 'sawtooth', gain: 0.26 });
  }

  playVictory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      this._playTone({ freq, duration: 0.24, type: 'triangle', gain: 0.24, delay: i * 0.09 });
    });
  }

  playGameOver() {
    [330, 277.18, 220].forEach((freq, i) => {
      this._playTone({ freq, duration: 0.26, type: 'sawtooth', gain: 0.2, delay: i * 0.12 });
    });
  }
}
