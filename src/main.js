import { CANVAS_WIDTH, CANVAS_HEIGHT, PALETTE } from './core/config.js';
import { GameLoop } from './core/gameLoop.js';
import { GAME_STATES, GameStateManager } from './core/gameState.js';
import { InputManager } from './core/input.js';
import { Player } from './entities/player.js';
import { AnemometerTower } from './entities/tower.js';
import { TowerInteractionSystem } from './systems/towerInteraction.js';
import { evaluateWindPuzzle } from './systems/windPuzzle.js';
import { EnvironmentRenderer } from './render/environment.js';
import { renderTowerGauge } from './render/gaugeRenderer.js';
import { DEFAULT_GRANARY_LAYOUT } from './levels/levelLayout.js';

const canvas = document.getElementById('gameCanvas');
if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('Could not find #gameCanvas element.');
}

const ctx = canvas.getContext('2d');
if (!ctx) {
  throw new Error('Could not initialize 2D rendering context.');
}

canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

const gameState = new GameStateManager();
const input = new InputManager();
const environment = new EnvironmentRenderer();
const towerInteraction = new TowerInteractionSystem();
const player = new Player(120, 564);

const demoTowers = [
  new AnemometerTower({ id: 't1', label: 'T1', x: 210, baseY: 496, height: 118, initialStep: 1, baseWind: 40, gain: 20, chuteAngleDeg: 0, targetWind: 60 }),
  new AnemometerTower({ id: 't2', label: 'T2', x: 430, baseY: 616, height: 130, initialStep: 3, baseWind: 36, gain: 20, chuteAngleDeg: 90, targetWind: 56 }),
  new AnemometerTower({ id: 't3', label: 'T3', x: 540, baseY: 430, height: 118, initialStep: 5, baseWind: 40, gain: 20, chuteAngleDeg: 180, targetWind: 60 }),
  new AnemometerTower({ id: 't4', label: 'T4', x: 845, baseY: 490, height: 118, initialStep: 2, baseWind: 38, gain: 20, chuteAngleDeg: 135, targetWind: 58 }),
  new AnemometerTower({ id: 't5', label: 'T5', x: 1075, baseY: 390, height: 118, initialStep: 6, baseWind: 40, gain: 20, chuteAngleDeg: 225, targetWind: 60 }),
];

evaluateWindPuzzle(demoTowers, null, gameState);

let elapsed = 0;

function handleRestart() {
  gameState.restartLevel();
  player.reset();
  demoTowers.forEach((t, idx) => {
    t.rotor.setStep([1, 3, 5, 2, 6][idx]);
    t.refundClaimed = false;
  });
  evaluateWindPuzzle(demoTowers, null, gameState);
}

function update(dt) {
  elapsed += dt;

  if (gameState.state === GAME_STATES.TITLE) {
    if (input.confirmPressed) {
      gameState.startLevel(0, 12);
      player.reset();
    }
    input.endFrame();
    return;
  }

  if (input.pausePressed && (gameState.state === GAME_STATES.PLAYING || gameState.state === GAME_STATES.PAUSED)) {
    gameState.togglePause();
  }

  if (input.restartPressed) {
    handleRestart();
  }

  if (gameState.state === GAME_STATES.PLAYING) {
    environment.update(dt);
    player.update(dt, input, DEFAULT_GRANARY_LAYOUT.platforms);
    const { rotatedTower } = towerInteraction.update(player, demoTowers, input, gameState);
    if (rotatedTower) {
      evaluateWindPuzzle(demoTowers, rotatedTower, gameState);
    }
    for (const tower of demoTowers) {
      tower.update(dt);
    }
  }

  input.endFrame();
}

function renderBackground() {
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, PALETTE.bgDark);
  grad.addColorStop(1, PALETTE.bgMid);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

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
}

function renderTitleScreen() {
  const cx = CANVAS_WIDTH / 2;
  const cy = CANVAS_HEIGHT / 2 - 40;

  ctx.save();
  ctx.translate(cx, cy - 30);
  ctx.rotate(elapsed * 1.5);
  ctx.strokeStyle = PALETTE.steelLight;
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const ax = Math.cos(a) * 42;
    const ay = Math.sin(a) * 42;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(ax, ay);
    ctx.stroke();
    ctx.fillStyle = PALETTE.grainGold;
    ctx.beginPath();
    ctx.arc(ax, ay, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.steelDark;
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.font = '700 40px "Segoe UI", sans-serif';
  ctx.fillText('G0535 GRANARY ANEMOMETER', cx, cy + 70);

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '500 18px "Segoe UI", sans-serif';
  ctx.fillText('Equalize silo-chute wind gauges within the move budget', cx, cy + 106);

  const pulse = 0.65 + 0.35 * Math.sin(elapsed * 4);
  ctx.fillStyle = `rgba(216, 166, 72, ${pulse})`;
  ctx.font = '700 20px "Segoe UI", sans-serif';
  ctx.fillText('PRESS ENTER OR SPACE TO START', cx, cy + 168);
}

function renderGameplay() {
  environment.render(ctx, DEFAULT_GRANARY_LAYOUT, elapsed);

  for (const tower of demoTowers) {
    tower.render(ctx);
    renderTowerGauge(ctx, tower, elapsed);
  }

  player.render(ctx);

  // Top HUD Bar
  ctx.fillStyle = 'rgba(13, 18, 25, 0.85)';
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
  ctx.fillText(`STAGE 08  •  STATE: ${gameState.state}`, 24, 33);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.font = '600 16px "Segoe UI", sans-serif';
  ctx.fillText(
    `MOVES LEFT: ${gameState.movesRemaining} / ${gameState.movesMax}   |   REFUNDED: ${gameState.movesRefunded}`,
    CANVAS_WIDTH / 2,
    33
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '500 14px "Segoe UI", sans-serif';
  ctx.fillText(`[A/D] Move  [W/Space] Jump  [Q/E] Rotate  [P] Pause  [R] Restart`, CANVAS_WIDTH - 24, 33);
}

function renderPauseOverlay() {
  ctx.fillStyle = 'rgba(8, 11, 16, 0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.font = '700 38px "Segoe UI", sans-serif';
  ctx.fillText('PAUSED', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 20);

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '500 18px "Segoe UI", sans-serif';
  ctx.fillText('Press P or ESC to Resume   •   Press R to Restart', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 24);
}

function render() {
  renderBackground();

  if (gameState.state === GAME_STATES.TITLE) {
    renderTitleScreen();
    return;
  }

  renderGameplay();

  if (gameState.state === GAME_STATES.PAUSED) {
    renderPauseOverlay();
  }
}

const loop = new GameLoop(update, render);
loop.start();
