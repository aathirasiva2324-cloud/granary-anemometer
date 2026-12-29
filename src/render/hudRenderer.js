import { CANVAS_WIDTH, CANVAS_HEIGHT, PALETTE } from '../core/config.js';
import { GAME_STATES } from '../core/gameState.js';
import { getGaugeCondition } from '../systems/windPuzzle.js';

/**
 * Render the top HUD bar, optional tutorial instructions, and end-of-level overlays.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} params
 */
export function renderHUD(ctx, { gameState, levelConfig, towers, playerIntegrity = 3, fps, hasNextLevel }) {
  const matchedCount = towers.filter((t) => t.isMatched).length;

  // Top HUD Bar
  ctx.fillStyle = 'rgba(13, 18, 25, 0.9)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 54);
  ctx.strokeStyle = 'rgba(139, 155, 176, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 54);
  ctx.lineTo(CANVAS_WIDTH, 54);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.grainGold;
  ctx.font = '700 15px "Segoe UI", sans-serif';
  ctx.fillText(levelConfig.name.toUpperCase(), 20, 24);

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '500 12px "Segoe UI", sans-serif';
  ctx.fillText(`SCORE: ${gameState.totalScore}   •   ${gameState.statusMessage}`, 20, 43);

  ctx.textAlign = 'center';
  const lowMoves = gameState.movesRemaining <= 2;
  ctx.fillStyle = lowMoves ? PALETTE.signalRed : PALETTE.textPrimary;
  ctx.font = '700 15px "Segoe UI", sans-serif';
  ctx.fillText(
    `MOVES: ${gameState.movesRemaining}/${gameState.movesMax}  (+${gameState.movesRefunded})   •   GAUGES: ${matchedCount}/${towers.length}`,
    CANVAS_WIDTH / 2 + 120,
    24
  );

  // Safety integrity indicator pips
  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '600 12px "Segoe UI", sans-serif';
  ctx.fillText('SAFETY:', CANVAS_WIDTH / 2 + 52, 43);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < playerIntegrity ? PALETTE.signalGreen : 'rgba(229, 83, 75, 0.35)';
    ctx.fillRect(CANVAS_WIDTH / 2 + 88 + i * 16, 34, 12, 8);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '500 13px "Segoe UI", sans-serif';
  ctx.fillText(`[Q/E] Rotate  [P] Pause  [R] Restart  •  ${fps} FPS`, CANVAS_WIDTH - 20, 24);

  // Objective pill (top-right under HUD)
  if (gameState.state === GAME_STATES.PLAYING && levelConfig.objective) {
    const objText = `OBJECTIVE: ${levelConfig.objective} (${matchedCount}/${towers.length})`;
    ctx.font = '700 12px "Segoe UI", sans-serif';
    const pillW = Math.max(250, ctx.measureText(objText).width + 24);
    const px = CANVAS_WIDTH - pillW - 20;
    const py = 64;
    ctx.fillStyle = 'rgba(13, 18, 25, 0.84)';
    ctx.fillRect(px, py, pillW, 26);
    ctx.strokeStyle = matchedCount === towers.length ? PALETTE.signalGreen : 'rgba(108, 196, 238, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px, py, pillW, 26);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#dce4ee';
    ctx.fillText(objText, px + pillW / 2, py + 17);
  }

  // Dynamic Tutorial instruction card (Level 1)
  if (gameState.state === GAME_STATES.PLAYING && levelConfig.tutorialHints?.length) {
    const selectedTower = towers.find((t) => t.isSelected);
    const activeStep = selectedTower && !selectedTower.isMatched ? 1 : matchedCount > 0 ? 2 : 0;

    const boxW = 540;
    const boxH = 22 + levelConfig.tutorialHints.length * 19;
    const bx = 20;
    const by = 64;

    ctx.fillStyle = 'rgba(13, 18, 25, 0.84)';
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeStyle = 'rgba(216, 166, 72, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, boxW, boxH);

    ctx.textAlign = 'left';
    ctx.font = '500 13px "Segoe UI", sans-serif';
    levelConfig.tutorialHints.forEach((hint, i) => {
      const isCurrent = i === activeStep;
      ctx.fillStyle = isCurrent ? '#ffd166' : i === 2 && matchedCount > 0 ? '#4cd97b' : '#9aa8b8';
      ctx.fillText(isCurrent ? `▶ ${hint}` : `   ${hint}`, bx + 12, by + 20 + i * 19);
    });
  }

  // Selected Tower telemetry panel (bottom-left when near a tower)
  if (gameState.state === GAME_STATES.PLAYING) {
    const selected = towers.find((t) => t.isSelected);
    if (selected) {
      const cond = getGaugeCondition(selected);
      const condColor =
        cond === 'MATCHED' ? PALETTE.signalGreen : cond === 'CLOSE' ? '#ffd166' : '#6cc4ee';
      ctx.fillStyle = 'rgba(13, 18, 25, 0.88)';
      ctx.fillRect(16, CANVAS_HEIGHT - 68, 360, 52);
      ctx.strokeStyle = condColor;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(16, CANVAS_HEIGHT - 68, 360, 52);

      ctx.textAlign = 'left';
      ctx.fillStyle = PALETTE.grainGold;
      ctx.font = '700 13px "Segoe UI", sans-serif';
      ctx.fillText(
        `TOWER ${selected.label}  •  ROTOR ${selected.rotor.getAngleDegrees()}°  •  CHUTE ${selected.chuteAngleDeg}°`,
        28,
        CANVAS_HEIGHT - 46
      );
      ctx.fillStyle = condColor;
      ctx.font = '600 13px "Segoe UI", sans-serif';
      ctx.fillText(
        `WIND: ${selected.currentWind} / ${selected.targetWind} m/s  [${cond}]   •   [Q/E] Adjust`,
        28,
        CANVAS_HEIGHT - 26
      );
    }
  }

  // Pause overlay
  if (gameState.state === GAME_STATES.PAUSED) {
    ctx.fillStyle = 'rgba(8, 11, 16, 0.74)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.textPrimary;
    ctx.font = '700 38px "Segoe UI", sans-serif';
    ctx.fillText('PAUSED', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 18);
    ctx.fillStyle = PALETTE.textMuted;
    ctx.font = '500 18px "Segoe UI", sans-serif';
    ctx.fillText('Press P or ESC to Resume   •   Press R to Restart', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 24);
  }

  // Level Complete overlay
  if (gameState.state === GAME_STATES.LEVEL_COMPLETE) {
    ctx.fillStyle = 'rgba(8, 16, 12, 0.84)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.signalGreen;
    ctx.font = '700 40px "Segoe UI", sans-serif';
    ctx.fillText('ALL GAUGES EQUALIZED!', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 64);

    ctx.fillStyle = PALETTE.textPrimary;
    ctx.font = '600 17px "Segoe UI", sans-serif';
    ctx.fillText(
      `Moves Used: ${gameState.movesUsed}   •   Exact-Match Refunds: +${gameState.movesRefunded}   •   Moves Left: ${gameState.movesRemaining}`,
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2 - 20
    );

    if (gameState.lastBreakdown) {
      const b = gameState.lastBreakdown;
      ctx.fillStyle = '#b9c7d6';
      ctx.font = '500 15px "Segoe UI", sans-serif';
      ctx.fillText(
        `Base +${b.baseBonus}   |   Efficiency +${b.efficiencyBonus}   |   Refunds +${b.refundBonus}   |   Safety +${b.safetyBonus}`,
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2 + 14
      );
      ctx.fillStyle = PALETTE.grainGold;
      ctx.font = '700 22px "Segoe UI", sans-serif';
      ctx.fillText(`LEVEL SCORE: ${b.levelScore}   •   CAMPAIGN TOTAL: ${b.totalScore}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 52);
    }

    ctx.fillStyle = PALETTE.textPrimary;
    ctx.font = '700 18px "Segoe UI", sans-serif';
    ctx.fillText(
      hasNextLevel ? 'Press ENTER or SPACE for Level 2   •   Press R to Replay' : 'Press R to Replay',
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2 + 96
    );
  }

  // Campaign Victory overlay
  if (gameState.state === GAME_STATES.CAMPAIGN_VICTORY) {
    ctx.fillStyle = 'rgba(7, 15, 13, 0.88)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.textAlign = 'center';

    ctx.fillStyle = PALETTE.grainGold;
    ctx.font = '700 16px "Segoe UI", sans-serif';
    ctx.fillText('G0535 GRANARY ANEMOMETER', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 112);

    ctx.fillStyle = PALETTE.signalGreen;
    ctx.font = '700 42px "Segoe UI", sans-serif';
    ctx.fillText('CAMPAIGN COMPLETE!', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 68);

    ctx.fillStyle = PALETTE.textPrimary;
    ctx.font = '600 18px "Segoe UI", sans-serif';
    ctx.fillText(
      'Both granary sectors stabilized and all wind-speed gauges equalized.',
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2 - 28
    );

    ctx.fillStyle = '#b9c7d6';
    ctx.font = '500 16px "Segoe UI", sans-serif';
    ctx.fillText(
      `Total Moves Used: ${gameState.totalMovesUsed}   •   Total Refunds: +${gameState.totalMovesRefunded}`,
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2 + 10
    );

    ctx.fillStyle = PALETTE.grainGold;
    ctx.font = '700 26px "Segoe UI", sans-serif';
    ctx.fillText(
      `FINAL SCORE: ${gameState.totalScore}   •   BEST: ${gameState.bestScore}`,
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2 + 54
    );

    ctx.fillStyle = PALETTE.textPrimary;
    ctx.font = '700 18px "Segoe UI", sans-serif';
    ctx.fillText('Press ENTER / SPACE to Play Again   •   Press R to Replay Level 2', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 104);
  }

  // Game Over overlay
  if (gameState.state === GAME_STATES.GAME_OVER) {
    ctx.fillStyle = 'rgba(20, 8, 10, 0.84)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.signalRed;
    ctx.font = '700 40px "Segoe UI", sans-serif';
    ctx.fillText('SHIFT HALTED', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 44);

    ctx.fillStyle = PALETTE.textPrimary;
    ctx.font = '500 18px "Segoe UI", sans-serif';
    ctx.fillText(gameState.statusMessage, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);

    ctx.fillStyle = '#b9c7d6';
    ctx.font = '500 15px "Segoe UI", sans-serif';
    ctx.fillText(`Gauges Equalized: ${matchedCount}/${towers.length}   •   Moves Used: ${gameState.movesUsed}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 32);

    ctx.fillStyle = PALETTE.grainGold;
    ctx.font = '700 18px "Segoe UI", sans-serif';
    ctx.fillText('Press R or ENTER to Retry Level', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 74);
  }
}
