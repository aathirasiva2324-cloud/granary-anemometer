/**
 * Pooled wind-particle system rendering directional airflow streams around towers
 * using O(1) ring-buffer allocation and batched path rendering.
 */
export class WindParticleSystem {
  constructor(maxParticles = 75) {
    this.particles = Array.from({ length: maxParticles }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      matched: false,
    }));
    this._cursor = 0;
    this.spawnTimer = 0;
  }

  /**
   * @param {number} dt
   * @param {import('../entities/tower.js').AnemometerTower[]} towers
   */
  update(dt, towers) {
    this.spawnTimer += dt;
    if (this.spawnTimer >= 0.06 && towers.length > 0) {
      this.spawnTimer = 0;
      for (const tower of towers) {
        this._spawnForTower(tower);
      }
    }

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
      }
    }
  }

  _spawnForTower(tower) {
    const len = this.particles.length;
    let slot = null;
    for (let i = 0; i < len; i++) {
      const idx = (this._cursor + i) % len;
      if (!this.particles[idx].active) {
        slot = this.particles[idx];
        this._cursor = (idx + 1) % len;
        break;
      }
    }
    if (!slot) return;

    const speed = 45 + tower.currentWind * 1.4;
    const rad = ((tower.chuteAngleDeg - 90) * Math.PI) / 180;
    slot.active = true;
    slot.x = tower.rotorX - Math.cos(rad) * 28 + (Math.random() - 0.5) * 16;
    slot.y = tower.rotorY - Math.sin(rad) * 28 + (Math.random() - 0.5) * 16;
    slot.vx = Math.cos(rad) * speed;
    slot.vy = Math.sin(rad) * speed;
    slot.maxLife = 0.45 + Math.random() * 0.25;
    slot.life = slot.maxLife;
    slot.matched = tower.isMatched;
  }

  /** @param {CanvasRenderingContext2D} ctx */
  render(ctx) {
    ctx.save();
    ctx.lineWidth = 1.6;

    // Batch unmatched particles into 1 stroke call
    ctx.strokeStyle = 'rgba(148, 210, 245, 0.42)';
    ctx.beginPath();
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active || p.matched) continue;
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.08, p.y - p.vy * 0.08);
    }
    ctx.stroke();

    // Batch matched particles into 1 stroke call
    ctx.strokeStyle = 'rgba(76, 217, 123, 0.48)';
    ctx.beginPath();
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active || !p.matched) continue;
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.08, p.y - p.vy * 0.08);
    }
    ctx.stroke();

    ctx.restore();
  }
}
