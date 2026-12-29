import { CANVAS_WIDTH, CANVAS_HEIGHT, PALETTE } from './core/config.js';
import { GameLoop } from './core/gameLoop.js';

const canvas = document.getElementById('gameCanvas');
if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('Could not find #gameCanvas element.');
}

const ctx = canvas.getContext('2d');
if (!ctx) {
  throw new Error('Could not initialize 2D rendering context.');
}

// Enforce logical 1280x720 coordinate space
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

let elapsed = 0;

function update(dt) {
  elapsed += dt;
}

function render() {
  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, PALETTE.bgDark);
  grad.addColorStop(1, PALETTE.bgMid);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Subtle blueprint grid
  ctx.strokeStyle = 'rgba(139, 155, 176, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= CANVAS_WIDTH; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CANVAS_HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y <= CANVAS_HEIGHT; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CANVAS_WIDTH, y);
    ctx.stroke();
  }

  // Animated calibration anemometer emblem at center
  const cx = CANVAS_WIDTH / 2;
  const cy = CANVAS_HEIGHT / 2 - 20;
  const angle = elapsed * 1.8;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.strokeStyle = PALETTE.steelLight;
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    const armAngle = (i * Math.PI * 2) / 3;
    const ax = Math.cos(armAngle) * 46;
    const ay = Math.sin(armAngle) * 46;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(ax, ay);
    ctx.stroke();

    ctx.fillStyle = PALETTE.grainGold;
    ctx.beginPath();
    ctx.arc(ax, ay, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.steelDark;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Title & engine status
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.font = '700 32px "Segoe UI", sans-serif';
  ctx.fillText('G0535 GRANARY ANEMOMETER', cx, cy + 100);

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '500 16px "Segoe UI", sans-serif';
  ctx.fillText(`1280×720 16:9 Canvas Engine Ready  •  ${loop.fps} FPS`, cx, cy + 132);
}

const loop = new GameLoop(update, render);
loop.start();
