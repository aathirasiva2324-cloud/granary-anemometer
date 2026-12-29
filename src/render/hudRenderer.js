import { CANVAS_WIDTH, CANVAS_HEIGHT, PALETTE } from '../core/config.js';
import { GAME_STATES } from '../core/gameState.js';

/**
 * Render the top HUD bar, optional tutorial instructions, and end-of-level overlays.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} params
 */
export function renderHUD(ctx, { gameState, levelConfig, towers, fps, hasNextLevel }) {
  const matchedCount = towers.filter((t) => t.isMatched).length;

  // Top HUD Bar
  ctx.fillStyle = 'rgba(13, 18, 25, 0.88)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 54);
  ctx.strokeStyle = 'rgba(139, 155, 176, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 54);
  ctx.lineTo(CANVAS_WIDTH, 54);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.grainGold;
  ctx.font = '700 16px "Segoe UI", sans-serif';
  ctx.fillText(levelConfig.name.toUpperCase(), 24, 33);

  ctx.textAlign = 'center';
  const lowMoves = gameState.movesRemaining <= 2;
  ctx.fillStyle = lowMoves ? PALETTE.signalRed : PALETTE.textPrimary;
  ctx.font = '700 16px "Segoe UI", sans-serif';
  ctx.fillText(
    `MOVES: ${gameState.movesRemaining}/${gameState.movesMax}   •   REFUNDED: +${gameState.movesRefunded}   •   GAUGES: ${matchedCount}/${towers.length}`,
    CANVAS_WIDTH / 2 + 20,
    33
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '500 13px "Segoe UI", sans-serif';
  ctx.fillText(`[Q/E] Rotate  [P] Pause  [R] Restart  •  ${fps} FPS`, CANVAS_WIDTH - 24, 33);

  // Tutorial instruction card (Level 1)
  if (gameState.state === GAME_STATES.PLAYING && levelConfig.tutorialHints?.length) {
    const boxW = 540;
    const boxH = 22 + levelConfig.tutorialHints.length * 19;
    const bx = 24;
    const by = 66;

    ctx.fillStyle = 'rgba(13, 18, 25, 0.78)';
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeStyle = 'rgba(216, 166, 72, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, boxW, boxH);

    ctx.textAlign = 'left';
    ctx.font = '500 13px "Segoe UI", sans-serif';
    levelConfig.tutorialHints.forEach((hint, i) => {
      ctx.fillStyle = i === 2 ? '#4cd97b' : '#dce4ee';
      ctx.fillText(hint, bx + 12, by + 20 + i * 19);
    });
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
    ctx.fillStyle = 'rgba(8, 16, 12, 0.78)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.signalGreen;
    ctx.font = '700 40px "Segoe UI", sans-serif';
    ctx.fillText('ALL GAUGES EQUALIZED!', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 36);

    ctx.fillStyle = PALETTE.textPrimary;
    ctx.font = '600 18px "Segoe UI", sans-serif';
    ctx.fillText(
      `Moves Used: ${gameState.movesUsed}   •   Moves Refunded: +${gameState.movesRefunded}   •   Moves Remaining: ${gameState.movesRemaining}`,
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2 + 8
    );

    ctx.fillStyle = PALETTE.grainGold;
    ctx.font = '700 18px "Segoe UI", sans-serif';
    ctx.fillText(
      hasNextLevel ? 'Press ENTER or SPACE for Next Level   •   Press R to Replay' : 'Press R to Replay',
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2 + 52
    );
  }

  // Game Over overlay
  if (gameState.state === GAME_STATES.GAME_OVER) {
    ctx.fillStyle = 'rgba(20, 8, 10, 0.8)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.signalRed;
    ctx.font = '700 40px "Segoe UI", sans-serif';
    ctx.fillText('SHIFT HALTED', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 32);

    ctx.fillStyle = PALETTE.textPrimary;
    ctx.font = '500 18px "Segoe UI", sans-serif';
    ctx.fillText(gameState.statusMessage, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 12);

    ctx.fillStyle = PALETTE.grainGold;
    ctx.font = '700 18px "Segoe UI", sans-serif';
    ctx.fillText('Press R to Restart Level', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 54);
  }
}
