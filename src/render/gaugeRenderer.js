/**
 * Renders industrial analog/digital wind-speed gauges and wind-stream indicators
 * for each non-connected anemometer tower.
 */
export function renderTowerGauge(ctx, tower, elapsed) {
  const gx = tower.x;
  const gy = tower.baseY - 82;
  const radius = 18;

  ctx.save();

  // Gauge housing
  ctx.fillStyle = '#141b23';
  ctx.beginPath();
  ctx.arc(gx, gy, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = tower.isMatched
    ? '#4cd97b'
    : tower.isSelected
      ? '#ffd166'
      : '#5b6d82';
  ctx.lineWidth = tower.isMatched ? 2.5 : 1.8;
  ctx.stroke();

  // Needle angle mapped from wind speed (0..80 m/s -> -135..+135 deg)
  const clamped = Math.max(0, Math.min(80, tower.currentWind));
  const norm = clamped / 80;
  const needleAngle = (-135 + norm * 270 - 90) * (Math.PI / 180);

  // Target tick mark on dial
  const targetNorm = Math.max(0, Math.min(80, tower.targetWind)) / 80;
  const targetAngle = (-135 + targetNorm * 270 - 90) * (Math.PI / 180);
  ctx.strokeStyle = '#4cd97b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(gx + Math.cos(targetAngle) * (radius - 6), gy + Math.sin(targetAngle) * (radius - 6));
  ctx.lineTo(gx + Math.cos(targetAngle) * (radius - 1), gy + Math.sin(targetAngle) * (radius - 1));
  ctx.stroke();

  // Needle
  ctx.strokeStyle = tower.isMatched ? '#4cd97b' : '#e5534b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(gx, gy);
  ctx.lineTo(gx + Math.cos(needleAngle) * (radius - 4), gy + Math.sin(needleAngle) * (radius - 4));
  ctx.stroke();

  // Digital readout pill below gauge
  ctx.fillStyle = 'rgba(13, 18, 25, 0.9)';
  ctx.fillRect(gx - 32, gy + radius + 3, 64, 18);
  ctx.strokeStyle = tower.isMatched ? '#4cd97b' : '#3a4859';
  ctx.lineWidth = 1;
  ctx.strokeRect(gx - 32, gy + radius + 3, 64, 18);

  ctx.textAlign = 'center';
  ctx.font = '700 11px "Segoe UI", sans-serif';
  ctx.fillStyle = tower.isMatched ? '#4cd97b' : '#eef3f8';
  ctx.fillText(`${tower.currentWind}/${tower.targetWind}`, gx, gy + radius + 16);

  // Subtle animated wind-streamlines near rotor proportional to currentWind
  const windAlpha = Math.min(0.55, 0.12 + (tower.currentWind / 80) * 0.4);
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
