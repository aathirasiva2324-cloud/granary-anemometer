import { getGaugeCondition } from '../systems/windPuzzle.js';

const CONDITION_COLORS = {
  MATCHED: '#4cd97b',
  CLOSE: '#ffd166',
  LOW: '#6cc4ee',
  HIGH: '#e5534b',
};

/**
 * Renders industrial analog/digital wind-speed gauges with smooth needle interpolation,
 * condition color coding, target zone tick, and wind-streamlines.
 */
export function renderTowerGauge(ctx, tower, elapsed) {
  const gx = tower.x;
  const gy = tower.baseY - 82;
  const radius = 19;
  const condition = getGaugeCondition(tower);
  const accentColor = CONDITION_COLORS[condition];
  const displayVal = typeof tower.displayWind === 'number' ? tower.displayWind : tower.currentWind;

  ctx.save();

  // Gauge housing
  ctx.fillStyle = '#141b23';
  ctx.beginPath();
  ctx.arc(gx, gy, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = tower.isSelected ? '#ffd166' : accentColor;
  ctx.lineWidth = tower.isMatched || tower.isSelected ? 2.4 : 1.6;
  ctx.stroke();

  // Scale arc (-135 deg to +135 deg)
  const startArc = (-135 - 90) * (Math.PI / 180);
  const endArc = (135 - 90) * (Math.PI / 180);
  ctx.strokeStyle = 'rgba(139, 155, 176, 0.28)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(gx, gy, radius - 4, startArc, endArc);
  ctx.stroke();

  // Active value arc
  const clamped = Math.max(0, Math.min(80, displayVal));
  const norm = clamped / 80;
  const needleAngle = (-135 + norm * 270 - 90) * (Math.PI / 180);
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(gx, gy, radius - 4, startArc, needleAngle);
  ctx.stroke();

  // Target tick mark on dial
  const targetNorm = Math.max(0, Math.min(80, tower.targetWind)) / 80;
  const targetAngle = (-135 + targetNorm * 270 - 90) * (Math.PI / 180);
  ctx.strokeStyle = '#4cd97b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(gx + Math.cos(targetAngle) * (radius - 7), gy + Math.sin(targetAngle) * (radius - 7));
  ctx.lineTo(gx + Math.cos(targetAngle) * (radius - 1), gy + Math.sin(targetAngle) * (radius - 1));
  ctx.stroke();

  // Smoothly interpolated needle
  ctx.strokeStyle = '#eef3f8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(gx, gy);
  ctx.lineTo(gx + Math.cos(needleAngle) * (radius - 5), gy + Math.sin(needleAngle) * (radius - 5));
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.arc(gx, gy, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Digital readout pill below gauge
  ctx.fillStyle = 'rgba(13, 18, 25, 0.92)';
  ctx.fillRect(gx - 34, gy + radius + 3, 68, 18);
  ctx.strokeStyle = tower.isMatched ? '#4cd97b' : '#3a4859';
  ctx.lineWidth = 1;
  ctx.strokeRect(gx - 34, gy + radius + 3, 68, 18);

  ctx.textAlign = 'center';
  ctx.font = '700 11px "Segoe UI", sans-serif';
  ctx.fillStyle = accentColor;
  ctx.fillText(`${tower.currentWind}/${tower.targetWind}`, gx, gy + radius + 16);

  // Subtle animated wind-streamlines near rotor proportional to currentWind
  const windAlpha = Math.min(0.6, 0.14 + (tower.currentWind / 80) * 0.44);
  ctx.strokeStyle = tower.isMatched
    ? `rgba(76, 217, 123, ${windAlpha})`
    : `rgba(186, 214, 240, ${windAlpha})`;
  ctx.lineWidth = 1.5;
  for (let i = -1; i <= 1; i++) {
    const offset = ((elapsed * (35 + tower.currentWind) + i * 18) % 44) - 22;
    const ly = tower.rotorY + i * 14;
    ctx.beginPath();
    ctx.moveTo(tower.rotorX - 38 + offset * 0.35, ly);
    ctx.lineTo(tower.rotorX - 22 + offset * 0.35, ly);
    ctx.stroke();
  }

  ctx.restore();
}
