import { aabbIntersects } from '../systems/physics.js';

/**
 * Industrial sector exit door that remains locked until all level gauges are equalized,
 * then smoothly slides open so the player can walk through to complete the level.
 */
export class ExitDoor {
  /**
   * @param {object} config
   * @param {number} config.x
   * @param {number} config.y Top-left Y (door rests at y + height)
   */
  constructor({ x = 1184, y = 544 } = {}) {
    this.x = x;
    this.y = y;
    this.width = 48;
    this.height = 72;
    this.isOpen = false;
    this.openProgress = 0; // 0 = closed, 1 = fully open
    this.pulseTime = 0;
  }

  /** @param {boolean} open */
  setOpen(open) {
    this.isOpen = Boolean(open);
  }

  /**
   * Check whether the player is overlapping the open exit doorway.
   * @param {{x:number, y:number, width:number, height:number}} player
   */
  isPlayerAtDoor(player) {
    return aabbIntersects(player, {
      x: this.x + 8,
      y: this.y + 8,
      width: this.width - 16,
      height: this.height - 8,
    });
  }

  /** @param {number} dt */
  update(dt) {
    this.pulseTime += dt;
    const target = this.isOpen ? 1 : 0;
    const diff = target - this.openProgress;
    if (Math.abs(diff) < 0.01) {
      this.openProgress = target;
    } else {
      this.openProgress += diff * Math.min(1, 6 * dt);
    }
  }

  /** @param {CanvasRenderingContext2D} ctx */
  render(ctx) {
    ctx.save();

    // Outer steel airlock frame
    ctx.fillStyle = '#232c37';
    ctx.fillRect(this.x - 4, this.y - 6, this.width + 8, this.height + 6);

    // Dark interior doorway
    ctx.fillStyle = this.isOpen ? '#0c1f17' : '#10151c';
    ctx.fillRect(this.x, this.y, this.width, this.height);

    // Glowing green portal aura when open
    if (this.openProgress > 0.05) {
      const alpha = (0.25 + 0.15 * Math.sin(this.pulseTime * 5)) * this.openProgress;
      ctx.fillStyle = `rgba(76, 217, 123, ${alpha})`;
      ctx.fillRect(this.x + 3, this.y + 3, this.width - 6, this.height - 3);
    }

    // Sliding double blast-door panels
    const panelMaxW = this.width / 2;
    const panelW = Math.max(0, panelMaxW * (1 - this.openProgress));
    if (panelW > 0.5) {
      ctx.fillStyle = '#3b4959';
      ctx.fillRect(this.x, this.y, panelW, this.height);
      ctx.fillRect(this.x + this.width - panelW, this.y, panelW, this.height);

      // Door hazard stripe
      ctx.fillStyle = this.isOpen ? '#4cd97b' : '#b57b28';
      ctx.fillRect(this.x, this.y + 32, panelW, 6);
      ctx.fillRect(this.x + this.width - panelW, this.y + 32, panelW, 6);
    }

    // Frame border
    ctx.strokeStyle = this.isOpen ? '#4cd97b' : '#6e8096';
    ctx.lineWidth = 2;
    ctx.strokeRect(this.x, this.y, this.width, this.height);

    // Status beacon above door
    const cx = this.x + this.width / 2;
    ctx.fillStyle = this.isOpen ? '#4cd97b' : '#e5534b';
    ctx.beginPath();
    ctx.arc(cx, this.y - 12, 5, 0, Math.PI * 2);
    ctx.fill();

    // Label badge
    ctx.fillStyle = 'rgba(13, 18, 25, 0.9)';
    ctx.fillRect(cx - 38, this.y - 38, 76, 18);
    ctx.strokeStyle = this.isOpen ? '#4cd97b' : '#5b6d82';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - 38, this.y - 38, 76, 18);

    ctx.textAlign = 'center';
    ctx.font = '700 10px "Segoe UI", sans-serif';
    ctx.fillStyle = this.isOpen ? '#4cd97b' : '#eef3f8';
    ctx.fillText(this.isOpen ? 'EXIT OPEN' : 'EXIT LOCKED', cx, this.y - 25);

    ctx.restore();
  }
}
