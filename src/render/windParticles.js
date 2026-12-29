/**
 * Pooled wind-particle system rendering directional airflow streams around towers
 * proportional to each tower's wind speed and match state.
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

    for (const p of this.particles) {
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
    const slot = this.particles.find((p) => !p.active);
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
    for (const p of this.particles) {
      if (!p.active) continue;
      const alpha = (p.life / p.maxLife) * 0.55;
      ctx.strokeStyle = p.matched
        ? `rgba(76, 217, 123, ${alpha})`
        : `rgba(148, 210, 245, ${alpha})`;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.08, p.y - p.vy * 0.08);
      ctx.stroke();
    }
    ctx.restore();
  }
}
