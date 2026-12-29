/**
 * Moving clogged auger hopper hazard that patrols along an industrial rail.
 * Contacting the hopper halts the player's shift.
 */
export class CloggedAugerHopper {
  /**
   * @param {object} config
   * @param {number} config.x
   * @param {number} config.y
   * @param {number} config.minX
   * @param {number} config.maxX
   * @param {number} [config.speed=120]
   * @param {number} [config.direction=1]
   */
  constructor({ x, y, minX, maxX, speed = 120, direction = 1 }) {
    this.x = x;
    this.y = y;
    this.minX = minX;
    this.maxX = maxX;
    this.speed = speed;
    this.direction = direction >= 0 ? 1 : -1;
    this.width = 46;
    this.height = 36;
    this.augerPhase = 0;
  }

  /** Slightly forgiving hitbox for fair platforming. */
  getHitbox() {
    return {
      x: this.x + 5,
      y: this.y + 4,
      width: this.width - 10,
      height: this.height - 6,
    };
  }

  /** @param {number} dt */
  update(dt) {
    this.x += this.speed * this.direction * dt;
    if (this.x <= this.minX) {
      this.x = this.minX;
      this.direction = 1;
    } else if (this.x + this.width >= this.maxX) {
      this.x = this.maxX - this.width;
      this.direction = -1;
    }
    this.augerPhase += dt * 10 * this.direction;
  }

  /** @param {CanvasRenderingContext2D} ctx */
  render(ctx) {
    ctx.save();

    // Patrol track rail
    ctx.strokeStyle = 'rgba(139, 155, 176, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(this.minX, this.y + this.height);
    ctx.lineTo(this.maxX, this.y + this.height);
    ctx.stroke();

    // Clogged grain mound on top
    ctx.fillStyle = '#c89232';
    ctx.beginPath();
    ctx.arc(this.x + this.width / 2, this.y + 5, 14, Math.PI, 0);
    ctx.fill();

    // Hopper funnel body
    ctx.fillStyle = '#2d3743';
    ctx.beginPath();
    ctx.moveTo(this.x, this.y + 4);
    ctx.lineTo(this.x + this.width, this.y + 4);
    ctx.lineTo(this.x + this.width - 7, this.y + this.height - 4);
    ctx.lineTo(this.x + 7, this.y + this.height - 4);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#e5534b';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Hazard stripe band
    ctx.fillStyle = '#e5534b';
    ctx.fillRect(this.x + 5, this.y + 11, this.width - 10, 6);
    ctx.fillStyle = '#ffd166';
    for (let sx = this.x + 7; sx < this.x + this.width - 10; sx += 10) {
      ctx.fillRect(sx, this.y + 11, 5, 6);
    }

    // Spinning auger screw window
    const cx = this.x + this.width / 2;
    const cy = this.y + 25;
    ctx.fillStyle = '#11161d';
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#eef3f8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(this.augerPhase) * 6, cy + Math.sin(this.augerPhase) * 6);
    ctx.lineTo(cx - Math.cos(this.augerPhase) * 6, cy - Math.sin(this.augerPhase) * 6);
    ctx.stroke();

    ctx.restore();
  }
}
