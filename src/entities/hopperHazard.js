/**
 * Moving clogged auger hopper hazard that patrols along an industrial rail
 * with readable endpoint pauses, jam vibration, and clogged grain overflow.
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
    this.turnPauseTimer = 0;
    this.jamTime = 0;
  }

  getCenterX() {
    return this.x + this.width / 2;
  }

  /** Slightly forgiving hitbox for fair platforming. */
  getHitbox() {
    return {
      x: this.x + 6,
      y: this.y + 5,
      width: this.width - 12,
      height: this.height - 7,
    };
  }

  /** @param {number} dt */
  update(dt) {
    this.jamTime += dt;

    if (this.turnPauseTimer > 0) {
      this.turnPauseTimer = Math.max(0, this.turnPauseTimer - dt);
      this.augerPhase += dt * 4 * this.direction;
      return;
    }

    this.x += this.speed * this.direction * dt;
    if (this.x <= this.minX) {
      this.x = this.minX;
      this.direction = 1;
      this.turnPauseTimer = 0.2;
    } else if (this.x + this.width >= this.maxX) {
      this.x = this.maxX - this.width;
      this.direction = -1;
      this.turnPauseTimer = 0.2;
    }
    this.augerPhase += dt * 10 * this.direction;
  }

  /** @param {CanvasRenderingContext2D} ctx */
  render(ctx) {
    const jitterY = Math.sin(this.jamTime * 34) * 0.9;
    const drawY = this.y + jitterY;

    ctx.save();

    // Patrol track rail
    ctx.strokeStyle = 'rgba(139, 155, 176, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(this.minX, this.y + this.height);
    ctx.lineTo(this.maxX, this.y + this.height);
    ctx.stroke();

    // End bumpers on rail
    ctx.fillStyle = '#5c6f85';
    ctx.fillRect(this.minX - 2, this.y + this.height - 6, 4, 8);
    ctx.fillRect(this.maxX - 2, this.y + this.height - 6, 4, 8);

    // Clogged grain mound on top
    ctx.fillStyle = '#c89232';
    ctx.beginPath();
    ctx.arc(this.x + this.width / 2, drawY + 5, 14, Math.PI, 0);
    ctx.fill();

    // Overflowing grain kernels
    ctx.fillStyle = '#e6b85c';
    for (let i = 0; i < 3; i++) {
      const dropY = drawY + 6 + ((this.jamTime * 28 + i * 7) % 14);
      const dropX = this.x + 12 + i * 11;
      ctx.fillRect(dropX, dropY, 2.5, 2.5);
    }

    // Hopper funnel body
    ctx.fillStyle = '#2d3743';
    ctx.beginPath();
    ctx.moveTo(this.x, drawY + 4);
    ctx.lineTo(this.x + this.width, drawY + 4);
    ctx.lineTo(this.x + this.width - 7, drawY + this.height - 4);
    ctx.lineTo(this.x + 7, drawY + this.height - 4);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#e5534b';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Hazard stripe band
    ctx.fillStyle = '#e5534b';
    ctx.fillRect(this.x + 5, drawY + 11, this.width - 10, 6);
    ctx.fillStyle = '#ffd166';
    for (let sx = this.x + 7; sx < this.x + this.width - 10; sx += 10) {
      ctx.fillRect(sx, drawY + 11, 5, 6);
    }

    // Spinning auger screw window
    const cx = this.x + this.width / 2;
    const cy = drawY + 25;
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
