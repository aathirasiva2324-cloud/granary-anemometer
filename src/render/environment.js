import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../core/config.js';

/**
 * Renders the 2D industrial grain-elevator environment:
 * background trusses, clerestory windows, grain silos, chutes, platforms, and ambient dust motes.
 */
export class EnvironmentRenderer {
  constructor() {
    this._cachedLayout = null;
    this._staticCanvas = null;
    this.motes = Array.from({ length: 42 }, (_, i) => ({
      x: (i * 197) % CANVAS_WIDTH,
      y: 70 + ((i * 131) % (CANVAS_HEIGHT - 160)),
      radius: 1 + (i % 3) * 0.7,
      speedX: 14 + (i % 5) * 6,
      speedY: -4 + (i % 3) * 3,
      alpha: 0.15 + (i % 4) * 0.08,
    }));
  }

  /** Build or reuse offscreen static layer for backdrop, windows, trusses, silos, and platforms. */
  _ensureStaticCache(layout) {
    if (typeof document === 'undefined') return null;
    if (this._cachedLayout === layout && this._staticCanvas) {
      return this._staticCanvas;
    }

    const offscreen = this._staticCanvas || document.createElement('canvas');
    offscreen.width = CANVAS_WIDTH;
    offscreen.height = CANVAS_HEIGHT;
    const octx = offscreen.getContext('2d');
    if (!octx) return null;

    this._drawBackdrop(octx);
    this._drawClerestoryWindows(octx);
    this._drawStructuralTrusses(octx);
    this._drawSilos(octx, layout.silos || []);
    this._drawPlatforms(octx, layout.platforms || []);

    this._cachedLayout = layout;
    this._staticCanvas = offscreen;
    return offscreen;
  }

  /** @param {number} dt */
  update(dt) {
    for (const m of this.motes) {
      m.x += m.speedX * dt;
      m.y += m.speedY * dt;
      if (m.x > CANVAS_WIDTH + 10) m.x = -10;
      if (m.y < 60) m.y = CANVAS_HEIGHT - 100;
      if (m.y > CANVAS_HEIGHT - 90) m.y = 65;
    }
  }

  /**
   * Render the full grain-elevator backdrop, silos, chutes, and platforms.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{ silos: Array, chutes: Array, platforms: Array }} layout
   * @param {number} elapsed
   */
  render(ctx, layout, elapsed) {
    const cached = this._ensureStaticCache(layout);
    if (cached) {
      ctx.drawImage(cached, 0, 0);
    } else {
      this._drawBackdrop(ctx);
      this._drawClerestoryWindows(ctx);
      this._drawStructuralTrusses(ctx);
      this._drawSilos(ctx, layout.silos || []);
      this._drawPlatforms(ctx, layout.platforms || []);
    }
    this._drawChutes(ctx, layout.chutes || [], elapsed);
    this._drawDustMotes(ctx);
  }

  /** @param {CanvasRenderingContext2D} ctx */
  _drawBackdrop(ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    grad.addColorStop(0, '#121821');
    grad.addColorStop(0.55, '#192330');
    grad.addColorStop(1, '#11161d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Corrugated steel wall paneling
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
    ctx.lineWidth = 2;
    for (let x = 0; x < CANVAS_WIDTH; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 54);
      ctx.lineTo(x, CANVAS_HEIGHT - 96);
      ctx.stroke();
    }
  }

  /** @param {CanvasRenderingContext2D} ctx */
  _drawClerestoryWindows(ctx) {
    const windowY = 74;
    const windowW = 140;
    const windowH = 66;
    const positions = [90, 310, 570, 830, 1050];

    for (const wx of positions) {
      const skyGrad = ctx.createLinearGradient(0, windowY, 0, windowY + windowH);
      skyGrad.addColorStop(0, '#2a4059');
      skyGrad.addColorStop(1, '#4c657d');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(wx, windowY, windowW, windowH);

      // Light beam cast downward
      const beam = ctx.createLinearGradient(wx, windowY + windowH, wx + 40, windowY + 260);
      beam.addColorStop(0, 'rgba(186, 214, 240, 0.08)');
      beam.addColorStop(1, 'rgba(186, 214, 240, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(wx, windowY + windowH);
      ctx.lineTo(wx + windowW, windowY + windowH);
      ctx.lineTo(wx + windowW + 50, windowY + 270);
      ctx.lineTo(wx + 20, windowY + 270);
      ctx.closePath();
      ctx.fill();

      // Mullions & frame
      ctx.strokeStyle = '#25303d';
      ctx.lineWidth = 4;
      ctx.strokeRect(wx, windowY, windowW, windowH);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx + windowW / 2, windowY);
      ctx.lineTo(wx + windowW / 2, windowY + windowH);
      ctx.moveTo(wx, windowY + windowH / 2);
      ctx.lineTo(wx + windowW, windowY + windowH / 2);
      ctx.stroke();
    }
  }

  /** @param {CanvasRenderingContext2D} ctx */
  _drawStructuralTrusses(ctx) {
    // Overhead gantry beam
    ctx.fillStyle = '#232d39';
    ctx.fillRect(0, 154, CANVAS_WIDTH, 14);
    ctx.fillStyle = '#324050';
    ctx.fillRect(0, 154, CANVAS_WIDTH, 3);

    // Vertical steel columns
    const columns = [40, 420, 860, 1220];
    for (const cx of columns) {
      ctx.fillStyle = '#1f2833';
      ctx.fillRect(cx, 54, 18, CANVAS_HEIGHT - 150);
      ctx.fillStyle = '#2e3b4a';
      ctx.fillRect(cx + 2, 54, 4, CANVAS_HEIGHT - 150);
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {Array<{x:number, y:number, width:number, height:number, fillRatio?:number, label?:string}>} silos
   */
  _drawSilos(ctx, silos) {
    for (const silo of silos) {
      const { x, y, width, height, fillRatio = 0.65, label = '' } = silo;

      // Cylindrical body gradient
      const bodyGrad = ctx.createLinearGradient(x, 0, x + width, 0);
      bodyGrad.addColorStop(0, '#2c3744');
      bodyGrad.addColorStop(0.32, '#4a5a6e');
      bodyGrad.addColorStop(0.7, '#344150');
      bodyGrad.addColorStop(1, '#202832');

      ctx.fillStyle = bodyGrad;
      ctx.fillRect(x, y, width, height);

      // Conical roof cap
      ctx.fillStyle = '#3a4756';
      ctx.beginPath();
      ctx.moveTo(x - 6, y);
      ctx.lineTo(x + width / 2, y - 28);
      ctx.lineTo(x + width + 6, y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#57687d';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Horizontal corrugated ribs
      ctx.strokeStyle = 'rgba(15, 20, 26, 0.45)';
      ctx.lineWidth = 2;
      for (let ry = y + 22; ry < y + height - 10; ry += 22) {
        ctx.beginPath();
        ctx.moveTo(x, ry);
        ctx.lineTo(x + width, ry);
        ctx.stroke();
      }

      // Grain level sight-glass window
      const glassW = 14;
      const glassH = Math.min(90, height * 0.45);
      const glassX = x + width / 2 - glassW / 2;
      const glassY = y + height * 0.3;
      ctx.fillStyle = '#11161d';
      ctx.fillRect(glassX, glassY, glassW, glassH);

      const grainH = glassH * fillRatio;
      ctx.fillStyle = '#d8a648';
      ctx.fillRect(glassX + 2, glassY + glassH - grainH, glassW - 4, grainH);

      ctx.strokeStyle = '#6e8096';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(glassX, glassY, glassW, glassH);

      // Conical bottom hopper
      ctx.fillStyle = '#26313d';
      ctx.beginPath();
      ctx.moveTo(x, y + height);
      ctx.lineTo(x + width, y + height);
      ctx.lineTo(x + width * 0.65, y + height + 34);
      ctx.lineTo(x + width * 0.35, y + height + 34);
      ctx.closePath();
      ctx.fill();

      if (label) {
        ctx.fillStyle = 'rgba(238, 243, 248, 0.65)';
        ctx.font = '700 12px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, x + width / 2, y + 18);
      }
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {Array<{x1:number, y1:number, x2:number, y2:number, width?:number}>} chutes
   * @param {number} elapsed
   */
  _drawChutes(ctx, chutes, elapsed) {
    for (const chute of chutes) {
      const w = chute.width || 18;
      ctx.save();
      ctx.lineCap = 'round';

      // Outer pipe shadow
      ctx.strokeStyle = '#1b232c';
      ctx.lineWidth = w + 6;
      ctx.beginPath();
      ctx.moveTo(chute.x1, chute.y1);
      ctx.lineTo(chute.x2, chute.y2);
      ctx.stroke();

      // Galvanized duct body
      ctx.strokeStyle = '#4e5f73';
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(chute.x1, chute.y1);
      ctx.lineTo(chute.x2, chute.y2);
      ctx.stroke();

      // Animated grain/air flow dashes inside duct
      ctx.strokeStyle = 'rgba(216, 166, 72, 0.45)';
      ctx.lineWidth = Math.max(3, w * 0.25);
      ctx.setLineDash([10, 14]);
      ctx.lineDashOffset = -elapsed * 48;
      ctx.beginPath();
      ctx.moveTo(chute.x1, chute.y1);
      ctx.lineTo(chute.x2, chute.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {Array<{x:number, y:number, width:number, height:number, isGround?:boolean}>} platforms
   */
  _drawPlatforms(ctx, platforms) {
    for (const p of platforms) {
      if (p.isGround) {
        // Main concrete & steel floor slab
        ctx.fillStyle = '#1d252f';
        ctx.fillRect(p.x, p.y, p.width, p.height);
        ctx.fillStyle = '#3a4859';
        ctx.fillRect(p.x, p.y, p.width, 8);

        // Hazard trim along top edge
        ctx.fillStyle = '#b57b28';
        for (let sx = p.x; sx < p.x + p.width; sx += 40) {
          ctx.fillRect(sx, p.y + 8, 20, 4);
        }
        continue;
      }

      // Elevated steel catwalk platform
      ctx.fillStyle = '#2b3644';
      ctx.fillRect(p.x, p.y, p.width, p.height);

      // Top grating deck
      ctx.fillStyle = '#5c6f85';
      ctx.fillRect(p.x, p.y, p.width, 5);

      // Truss/rivet detail
      ctx.fillStyle = '#1b232d';
      for (let rx = p.x + 12; rx < p.x + p.width - 8; rx += 28) {
        ctx.fillRect(rx, p.y + 8, 6, Math.max(4, p.height - 11));
      }

      // End brackets
      ctx.fillStyle = '#d8a648';
      ctx.fillRect(p.x, p.y, 6, p.height);
      ctx.fillRect(p.x + p.width - 6, p.y, 6, p.height);
    }
  }

  /** @param {CanvasRenderingContext2D} ctx */
  _drawDustMotes(ctx) {
    for (const m of this.motes) {
      ctx.fillStyle = `rgba(232, 206, 150, ${m.alpha})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
