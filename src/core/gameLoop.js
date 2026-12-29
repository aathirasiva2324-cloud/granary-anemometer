import { MAX_DELTA_TIME } from './config.js';

/**
 * Manages a smooth requestAnimationFrame loop with clamped delta time and FPS tracking.
 */
export class GameLoop {
  /**
   * @param {(dt: number) => void} updateFn
   * @param {() => void} renderFn
   */
  constructor(updateFn, renderFn) {
    this.updateFn = updateFn;
    this.renderFn = renderFn;
    this.isRunning = false;
    this.rafId = null;
    this.lastTimestamp = 0;
    this.fps = 60;
    this._frameCount = 0;
    this._fpsTimer = 0;
    this._tick = this._tick.bind(this);
  }

  /** Start the animation loop. */
  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this._tick);
  }

  /** Stop the animation loop. */
  stop() {
    if (!this.isRunning) return;
    this.isRunning = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  /** @param {number} timestamp */
  _tick(timestamp) {
    if (!this.isRunning) return;

    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDt, 0), MAX_DELTA_TIME);

    this._frameCount += 1;
    this._fpsTimer += rawDt;
    if (this._fpsTimer >= 0.5) {
      this.fps = Math.round(this._frameCount / this._fpsTimer);
      this._frameCount = 0;
      this._fpsTimer = 0;
    }

    this.updateFn(dt);
    this.renderFn();

    this.rafId = requestAnimationFrame(this._tick);
  }
}
