import { CANVAS_WIDTH, PALETTE } from '../core/config.js';

/**
 * Player character entity with horizontal movement and state tracking.
 */
export class Player {
  /**
   * @param {number} x
   * @param {number} y
   */
  constructor(x = 140, y = 560) {
    this.spawnX = x;
    this.spawnY = y;
    this.x = x;
    this.y = y;
    this.width = 34;
    this.height = 52;
    this.vx = 0;
    this.vy = 0;
    this.moveSpeed = 290;
    this.facing = 1; // 1 = right, -1 = left
    this.isGrounded = true;
  }

  /** Reset player to spawn point. */
  reset(x = this.spawnX, y = this.spawnY) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.isGrounded = true;
  }

  /**
   * Update horizontal movement from keyboard input.
   * @param {number} dt
   * @param {import('../core/input.js').InputManager} input
   */
  update(dt, input) {
    let dir = 0;
    if (input.moveLeft) dir -= 1;
    if (input.moveRight) dir += 1;

    this.vx = dir * this.moveSpeed;
    if (dir !== 0) {
      this.facing = dir;
    }

    this.x += this.vx * dt;

    // Keep player inside playable stage bounds
    const margin = 24;
    if (this.x < margin) this.x = margin;
    if (this.x + this.width > CANVAS_WIDTH - margin) {
      this.x = CANVAS_WIDTH - margin - this.width;
    }
  }

  /**
   * Render player technician silhouette on canvas.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    const cx = this.x + this.width / 2;

    ctx.save();
    // Boots & legs
    ctx.fillStyle = '#1f2933';
    ctx.fillRect(this.x + 5, this.y + 36, 9, 16);
    ctx.fillRect(this.x + 20, this.y + 36, 9, 16);

    // Industrial jumpsuit torso
    ctx.fillStyle = '#3b6e8c';
    ctx.fillRect(this.x + 4, this.y + 16, this.width - 8, 22);

    // Safety vest stripe
    ctx.fillStyle = PALETTE.grainGold;
    ctx.fillRect(this.x + 4, this.y + 23, this.width - 8, 5);

    // Head
    ctx.fillStyle = '#e2c09d';
    ctx.beginPath();
    ctx.arc(cx, this.y + 11, 8, 0, Math.PI * 2);
    ctx.fill();

    // Hardhat
    ctx.fillStyle = '#e6a825';
    ctx.beginPath();
    ctx.arc(cx, this.y + 9, 9.5, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(cx + (this.facing > 0 ? -7 : -12), this.y + 8, 19, 3);
    ctx.restore();
  }
}
