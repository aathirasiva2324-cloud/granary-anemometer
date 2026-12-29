import { CANVAS_WIDTH, CANVAS_HEIGHT, PALETTE } from './core/config.js';
import { GameLoop } from './core/gameLoop.js';
import { GAME_STATES, GameStateManager } from './core/gameState.js';
import { InputManager } from './core/input.js';
import { Player } from './entities/player.js';
import { TowerInteractionSystem } from './systems/towerInteraction.js';
import { evaluateWindPuzzle } from './systems/windPuzzle.js';
import { aabbIntersects } from './systems/physics.js';
import { EnvironmentRenderer } from './render/environment.js';
import { WindParticleSystem } from './render/windParticles.js';
import { renderTowerGauge } from './render/gaugeRenderer.js';
import { renderHUD } from './render/hudRenderer.js';
import { SoundEngine } from './audio/soundEngine.js';
import { LEVEL_1_CONFIG } from './levels/level1.js';
import { LEVEL_2_CONFIG } from './levels/level2.js';
import { loadLevel } from './levels/levelLoader.js';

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

const LEVELS = [LEVEL_1_CONFIG, LEVEL_2_CONFIG];

const gameState = new GameStateManager();
const input = new InputManager();
const environment = new EnvironmentRenderer();
const windParticles = new WindParticleSystem();
const towerInteraction = new TowerInteractionSystem();
const player = new Player();
const sound = new SoundEngine();

let activeLevel = null;
let elapsed = 0;
let transitionAlpha = 0;

function startLevelByIndex(index, isRetry = false) {
  const config = LEVELS[index];
  activeLevel = loadLevel(config);
  gameState.startLevel(index, config.moveBudget, isRetry);
  player.reset(activeLevel.playerSpawn.x, activeLevel.playerSpawn.y);
  evaluateWindPuzzle(
    activeLevel.towers,
    null,
    gameState,
    player.integrity,
    index === LEVELS.length - 1
  );
  transitionAlpha = 0.85;
  sound.startAmbience();
}

startLevelByIndex(0);
gameState.returnToTitle();
transitionAlpha = 0;

// Wire accessible HTML toolbar & settings modal
const stageFrame = document.querySelector('.stage-frame');
const btnLevel1 = document.getElementById('btnLevel1');
const btnLevel2 = document.getElementById('btnLevel2');
const btnPause = document.getElementById('btnPause');
const btnRestart = document.getElementById('btnRestart');
const btnMute = document.getElementById('btnMute');
const volumeSlider = document.getElementById('volumeSlider');
const btnHelp = document.getElementById('btnHelp');
const helpModal = document.getElementById('helpModal');
const btnCloseHelp = document.getElementById('btnCloseHelp');
const btnContrast = document.getElementById('btnContrast');

function syncPauseButton() {
  if (btnPause) {
    btnPause.textContent = gameState.state === GAME_STATES.PAUSED ? 'Resume' : 'Pause';
  }
}

function syncAudioUI() {
  if (btnMute) btnMute.textContent = sound.muted ? 'Sound: Off' : 'Sound: On';
  if (volumeSlider) volumeSlider.value = String(Math.round(sound.volume * 100));
}
syncAudioUI();
syncPauseButton();

btnLevel1?.addEventListener('click', () => {
  sound.unlock();
  gameState.resetCampaign();
  startLevelByIndex(0, false);
  btnLevel1.blur();
});

btnLevel2?.addEventListener('click', () => {
  sound.unlock();
  gameState.resetCampaign();
  startLevelByIndex(1, false);
  btnLevel2.blur();
});

btnPause?.addEventListener('click', () => {
  sound.unlock();
  gameState.togglePause();
  syncPauseButton();
  btnPause.blur();
});

btnRestart?.addEventListener('click', () => {
  sound.unlock();
  if (gameState.state !== GAME_STATES.TITLE) {
    startLevelByIndex(gameState.currentLevelIndex, true);
  }
  btnRestart.blur();
});

btnMute?.addEventListener('click', () => {
  sound.unlock();
  sound.toggleMute();
  syncAudioUI();
  btnMute.blur();
});

volumeSlider?.addEventListener('input', (e) => {
  sound.unlock();
  sound.setVolume(Number(e.target.value) / 100);
});

btnHelp?.addEventListener('click', () => {
  helpModal?.classList.toggle('hidden');
  if (gameState.state === GAME_STATES.PLAYING) {
    gameState.togglePause();
  }
  syncPauseButton();
  btnHelp.blur();
});

btnCloseHelp?.addEventListener('click', () => {
  helpModal?.classList.add('hidden');
  if (gameState.state === GAME_STATES.PAUSED) {
    gameState.togglePause();
  }
  syncPauseButton();
  btnCloseHelp.blur();
});

btnContrast?.addEventListener('click', () => {
  const enabled = stageFrame?.classList.toggle('high-contrast');
  if (btnContrast) {
    btnContrast.textContent = enabled ? 'High Contrast: On' : 'High Contrast: Off';
  }
  btnContrast.blur();
});

function update(dt) {
  elapsed += dt;
  if (transitionAlpha > 0) {
    transitionAlpha = Math.max(0, transitionAlpha - dt * 2.4);
  }

  if (input.mutePressed) {
    sound.unlock();
    sound.toggleMute();
    syncAudioUI();
  }

  if (input.selectLevel1Pressed) {
    sound.unlock();
    gameState.resetCampaign();
    startLevelByIndex(0, false);
    input.endFrame();
    return;
  }

  if (input.selectLevel2Pressed) {
    sound.unlock();
    gameState.resetCampaign();
    startLevelByIndex(1, false);
    input.endFrame();
    return;
  }

  if (gameState.state === GAME_STATES.TITLE) {
    if (input.confirmPressed) {
      sound.unlock();
      gameState.resetCampaign();
      startLevelByIndex(0);
    }
    input.endFrame();
    return;
  }

  if (input.pausePressed) {
    if (helpModal && !helpModal.classList.contains('hidden')) {
      helpModal.classList.add('hidden');
      if (gameState.state === GAME_STATES.PAUSED) {
        gameState.togglePause();
      }
      syncPauseButton();
      input.endFrame();
      return;
    }
    if (gameState.state === GAME_STATES.PLAYING || gameState.state === GAME_STATES.PAUSED) {
      gameState.togglePause();
      syncPauseButton();
    }
  }

  if (input.restartPressed) {
    startLevelByIndex(gameState.currentLevelIndex, true);
    input.endFrame();
    return;
  }

  if (gameState.state === GAME_STATES.LEVEL_COMPLETE && input.confirmPressed) {
    const nextIdx = gameState.currentLevelIndex + 1;
    if (nextIdx < LEVELS.length) {
      startLevelByIndex(nextIdx, false);
    }
    input.endFrame();
    return;
  }

  if (gameState.state === GAME_STATES.CAMPAIGN_VICTORY && input.confirmPressed) {
    gameState.resetCampaign();
    startLevelByIndex(0, false);
    input.endFrame();
    return;
  }

  if (gameState.state === GAME_STATES.GAME_OVER && input.confirmPressed) {
    startLevelByIndex(gameState.currentLevelIndex, true);
    input.endFrame();
    return;
  }

  if (gameState.state === GAME_STATES.PLAYING && activeLevel) {
    const wasGrounded = player.isGrounded;
    environment.update(dt);
    player.update(dt, input, activeLevel.layout.platforms);
    if (wasGrounded && !player.isGrounded && player.vy < 0) {
      sound.playJump();
    }

    const prevRefunded = gameState.movesRefunded;
    const { rotatedTower } = towerInteraction.update(player, activeLevel.towers, input, gameState);
    if (rotatedTower) {
      sound.playRotate();
      evaluateWindPuzzle(
        activeLevel.towers,
        rotatedTower,
        gameState,
        player.integrity,
        gameState.currentLevelIndex === LEVELS.length - 1
      );
      if (gameState.movesRefunded > prevRefunded) {
        sound.playExactMatch();
      }
      if (gameState.state === GAME_STATES.LEVEL_COMPLETE || gameState.state === GAME_STATES.CAMPAIGN_VICTORY) {
        sound.playVictory();
      } else if (gameState.state === GAME_STATES.GAME_OVER) {
        sound.playGameOver();
      }
    }

    for (const tower of activeLevel.towers) {
      tower.update(dt);
    }
    windParticles.update(dt, activeLevel.towers);

    for (const hazard of activeLevel.hazards) {
      hazard.update(dt);
      if (aabbIntersects(player.getHitbox(), hazard.getHitbox())) {
        const hit = player.applyHazardHit(hazard.getCenterX());
        if (hit) {
          sound.playHazardHit();
          gameState.recordHazardHit(player.integrity);
          if (player.integrity <= 0) {
            gameState.failLevel('Safety gear overwhelmed by clogged auger hoppers! Press R to restart.');
            sound.playGameOver();
            break;
          }
        }
      }
    }
  }

  input.endFrame();
}

function renderTitleScreen() {
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, PALETTE.bgDark);
  grad.addColorStop(1, PALETTE.bgMid);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const cx = CANVAS_WIDTH / 2;
  const cy = CANVAS_HEIGHT / 2 - 55;

  ctx.save();
  ctx.translate(cx, cy - 34);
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
  ctx.fillText('G0535 GRANARY ANEMOMETER', cx, cy + 62);

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '500 18px "Segoe UI", sans-serif';
  ctx.fillText('Equalize non-connected silo-chute wind gauges within the move budget', cx, cy + 98);

  if (gameState.bestScore > 0) {
    ctx.fillStyle = PALETTE.signalGreen;
    ctx.font = '700 16px "Segoe UI", sans-serif';
    ctx.fillText(`BEST CAMPAIGN SCORE: ${gameState.bestScore}`, cx, cy + 132);
  }

  const pulse = 0.65 + 0.35 * Math.sin(elapsed * 4);
  ctx.fillStyle = `rgba(216, 166, 72, ${pulse})`;
  ctx.font = '700 20px "Segoe UI", sans-serif';
  ctx.fillText('PRESS ENTER OR SPACE TO START CAMPAIGN', cx, cy + 178);

  ctx.fillStyle = '#9aa8b8';
  ctx.font = '500 14px "Segoe UI", sans-serif';
  ctx.fillText('[1] Level 1: The First Wind   •   [2] Level 2: The Grain Challenge   •   [M] Mute', cx, cy + 214);
}

function render() {
  if (gameState.state === GAME_STATES.TITLE || !activeLevel) {
    renderTitleScreen();
    return;
  }

  environment.render(ctx, activeLevel.layout, elapsed);

  // Telemetry equalization bus linking all towers' match status visually
  if (activeLevel.towers.length > 1) {
    ctx.save();
    for (let i = 0; i < activeLevel.towers.length - 1; i++) {
      const a = activeLevel.towers[i];
      const b = activeLevel.towers[i + 1];
      const bothMatched = a.isMatched && b.isMatched;
      ctx.strokeStyle = bothMatched
        ? 'rgba(76, 217, 123, 0.55)'
        : 'rgba(139, 155, 176, 0.22)';
      ctx.lineWidth = bothMatched ? 2.5 : 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.baseY - 40);
      ctx.lineTo(b.x, b.baseY - 40);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const tower of activeLevel.towers) {
    tower.render(ctx);
    renderTowerGauge(ctx, tower, elapsed);
  }

  windParticles.render(ctx);

  for (const hazard of activeLevel.hazards) {
    hazard.render(ctx);
  }

  player.render(ctx);

  renderHUD(ctx, {
    gameState,
    levelConfig: activeLevel.config,
    towers: activeLevel.towers,
    playerIntegrity: player.integrity,
    fps: loop.fps,
    hasNextLevel: gameState.currentLevelIndex + 1 < LEVELS.length,
  });

  if (transitionAlpha > 0) {
    ctx.fillStyle = `rgba(9, 12, 16, ${transitionAlpha})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }
}

const loop = new GameLoop(update, render);
loop.start();
