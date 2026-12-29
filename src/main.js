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
sound.bindAutoUnlock();

let activeLevel = null;
let elapsed = 0;
let transitionAlpha = 0;

// DOM UI Elements
const stageFrame = document.querySelector('.stage-frame');
const mainMenu = document.getElementById('mainMenu');
const menuBestScore = document.getElementById('menuBestScore');
const btnStartGame = document.getElementById('btnStartGame');
const btnMenuLevel2 = document.getElementById('btnMenuLevel2');
const btnHowToPlay = document.getElementById('btnHowToPlay');
const btnSettings = document.getElementById('btnSettings');

const gameToolbar = document.getElementById('gameToolbar');
const btnMenu = document.getElementById('btnMenu');
const btnLevel1 = document.getElementById('btnLevel1');
const btnLevel2 = document.getElementById('btnLevel2');
const btnPause = document.getElementById('btnPause');
const btnRestart = document.getElementById('btnRestart');
const btnMute = document.getElementById('btnMute');
const volumeSlider = document.getElementById('volumeSlider');
const btnHelp = document.getElementById('btnHelp');

const helpModal = document.getElementById('helpModal');
const btnCloseHelp = document.getElementById('btnCloseHelp');

const settingsModal = document.getElementById('settingsModal');
const btnSettingsMute = document.getElementById('btnSettingsMute');
const settingsVolume = document.getElementById('settingsVolume');
const btnContrast = document.getElementById('btnContrast');
const btnCloseSettings = document.getElementById('btnCloseSettings');

function syncUI() {
  const isTitle = gameState.state === GAME_STATES.TITLE;
  mainMenu?.classList.toggle('hidden', !isTitle);
  gameToolbar?.classList.toggle('hidden', isTitle);

  if (menuBestScore) {
    if (gameState.bestScore > 0) {
      menuBestScore.textContent = `BEST CAMPAIGN SCORE: ${gameState.bestScore}`;
      menuBestScore.classList.remove('hidden');
    } else {
      menuBestScore.classList.add('hidden');
    }
  }

  const unlocked = gameState.level2Unlocked;
  if (btnMenuLevel2) {
    btnMenuLevel2.disabled = !unlocked;
    btnMenuLevel2.textContent = unlocked ? 'LEVEL 2: THE GRAIN CHALLENGE' : 'LEVEL 2 (LOCKED)';
    btnMenuLevel2.title = unlocked ? 'Play Level 2' : 'Complete Level 1 to unlock Level 2';
  }
  if (btnLevel2) {
    btnLevel2.disabled = !unlocked;
    btnLevel2.textContent = unlocked ? 'L2' : 'L2 🔒';
    btnLevel2.title = unlocked ? 'Start Level 2' : 'Complete Level 1 to unlock Level 2';
  }

  if (btnPause) {
    btnPause.textContent = gameState.state === GAME_STATES.PAUSED ? 'Resume' : 'Pause';
  }

  const soundText = sound.muted ? 'Sound: Off' : 'Sound: On';
  const volStr = String(Math.round(sound.volume * 100));
  if (btnMute) btnMute.textContent = soundText;
  if (btnSettingsMute) btnSettingsMute.textContent = soundText;
  if (volumeSlider) volumeSlider.value = volStr;
  if (settingsVolume) settingsVolume.value = volStr;
}

function startLevelByIndex(index, isRetry = false) {
  if (index === 1 && !gameState.level2Unlocked) return;

  const config = LEVELS[index];
  activeLevel = loadLevel(config);
  gameState.startLevel(index, config.moveBudget, isRetry);
  player.reset(activeLevel.playerSpawn.x, activeLevel.playerSpawn.y);
  evaluateWindPuzzle(
    activeLevel.towers,
    null,
    gameState,
    player.integrity,
    index === LEVELS.length - 1,
    Boolean(activeLevel.exitDoor)
  );
  transitionAlpha = 0.85;
  sound.startAmbience();
  sound.startMusic();
  syncUI();
}

function returnToMainMenu() {
  activeLevel = loadLevel(LEVEL_1_CONFIG);
  evaluateWindPuzzle(activeLevel.towers, null, gameState, 3, false);
  gameState.returnToTitle();
  syncUI();
}

// Initialize on Main Menu with Level 1 animated granary background
activeLevel = loadLevel(LEVEL_1_CONFIG);
evaluateWindPuzzle(activeLevel.towers, null, gameState, 3, false);
gameState.returnToTitle();
syncUI();

// Main Menu button handlers
btnStartGame?.addEventListener('click', () => {
  sound.unlock();
  sound.playClick();
  gameState.resetCampaign();
  startLevelByIndex(0, false);
  btnStartGame.blur();
});

btnMenuLevel2?.addEventListener('click', () => {
  if (!gameState.level2Unlocked) return;
  sound.unlock();
  sound.playClick();
  gameState.resetCampaign();
  startLevelByIndex(1, false);
  btnMenuLevel2.blur();
});

btnHowToPlay?.addEventListener('click', () => {
  sound.unlock();
  sound.playClick();
  helpModal?.classList.remove('hidden');
  btnHowToPlay.blur();
});

btnSettings?.addEventListener('click', () => {
  sound.unlock();
  sound.playClick();
  settingsModal?.classList.remove('hidden');
  btnSettings.blur();
});

// Toolbar button handlers
btnMenu?.addEventListener('click', () => {
  sound.unlock();
  sound.playClick();
  returnToMainMenu();
  btnMenu.blur();
});

btnLevel1?.addEventListener('click', () => {
  sound.unlock();
  sound.playClick();
  gameState.resetCampaign();
  startLevelByIndex(0, false);
  btnLevel1.blur();
});

btnLevel2?.addEventListener('click', () => {
  if (!gameState.level2Unlocked) return;
  sound.unlock();
  sound.playClick();
  gameState.resetCampaign();
  startLevelByIndex(1, false);
  btnLevel2.blur();
});

btnPause?.addEventListener('click', () => {
  sound.unlock();
  sound.playClick();
  gameState.togglePause();
  syncUI();
  btnPause.blur();
});

btnRestart?.addEventListener('click', () => {
  sound.unlock();
  sound.playClick();
  if (gameState.state !== GAME_STATES.TITLE) {
    startLevelByIndex(gameState.currentLevelIndex, true);
  }
  btnRestart.blur();
});

function handleMuteToggle() {
  sound.unlock();
  sound.toggleMute();
  syncUI();
}

function handleVolumeChange(val) {
  sound.unlock();
  sound.setVolume(Number(val) / 100);
  syncUI();
}

btnMute?.addEventListener('click', () => {
  handleMuteToggle();
  btnMute.blur();
});

btnSettingsMute?.addEventListener('click', () => {
  handleMuteToggle();
  btnSettingsMute.blur();
});

volumeSlider?.addEventListener('input', (e) => handleVolumeChange(e.target.value));
settingsVolume?.addEventListener('input', (e) => handleVolumeChange(e.target.value));

btnHelp?.addEventListener('click', () => {
  sound.playClick();
  helpModal?.classList.toggle('hidden');
  if (gameState.state === GAME_STATES.PLAYING) {
    gameState.togglePause();
  }
  syncUI();
  btnHelp.blur();
});

btnCloseHelp?.addEventListener('click', () => {
  sound.playClick();
  helpModal?.classList.add('hidden');
  if (gameState.state === GAME_STATES.PAUSED) {
    gameState.togglePause();
  }
  syncUI();
  btnCloseHelp.blur();
});

btnCloseSettings?.addEventListener('click', () => {
  sound.playClick();
  settingsModal?.classList.add('hidden');
  btnCloseSettings.blur();
});

btnContrast?.addEventListener('click', () => {
  sound.playClick();
  const enabled = stageFrame?.classList.toggle('high-contrast');
  if (btnContrast) {
    btnContrast.textContent = enabled ? 'High Contrast: On' : 'High Contrast: Off';
  }
  btnContrast.blur();
});

function isAnyModalOpen() {
  return (
    (helpModal && !helpModal.classList.contains('hidden')) ||
    (settingsModal && !settingsModal.classList.contains('hidden'))
  );
}

function update(dt) {
  elapsed += dt;
  if (transitionAlpha > 0) {
    transitionAlpha = Math.max(0, transitionAlpha - dt * 2.4);
  }

  if (input.mutePressed) {
    handleMuteToggle();
  }

  // Close open modals on Esc/P
  if (input.pausePressed && isAnyModalOpen()) {
    helpModal?.classList.add('hidden');
    settingsModal?.classList.add('hidden');
    if (gameState.state === GAME_STATES.PAUSED) {
      gameState.togglePause();
    }
    syncUI();
    input.endFrame();
    return;
  }

  if (isAnyModalOpen()) {
    input.endFrame();
    return;
  }

  if (input.selectLevel1Pressed) {
    sound.unlock();
    gameState.resetCampaign();
    startLevelByIndex(0, false);
    input.endFrame();
    return;
  }

  if (input.selectLevel2Pressed && gameState.level2Unlocked) {
    sound.unlock();
    gameState.resetCampaign();
    startLevelByIndex(1, false);
    input.endFrame();
    return;
  }

  if (gameState.state === GAME_STATES.TITLE) {
    // Animate 2D industrial granary background on the start screen
    environment.update(dt);
    if (activeLevel) {
      for (const tower of activeLevel.towers) {
        tower.update(dt);
      }
      windParticles.update(dt, activeLevel.towers);
    }
    if (input.confirmPressed) {
      sound.unlock();
      gameState.resetCampaign();
      startLevelByIndex(0, false);
    }
    input.endFrame();
    return;
  }

  if (input.pausePressed && (gameState.state === GAME_STATES.PLAYING || gameState.state === GAME_STATES.PAUSED)) {
    gameState.togglePause();
    syncUI();
  }

  if (input.restartPressed) {
    startLevelByIndex(gameState.currentLevelIndex, true);
    input.endFrame();
    return;
  }

  if (gameState.state === GAME_STATES.LEVEL_COMPLETE && input.confirmPressed) {
    const nextIdx = gameState.currentLevelIndex + 1;
    if (nextIdx < LEVELS.length && gameState.level2Unlocked) {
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

    const { rotatedTower } = towerInteraction.update(player, activeLevel.towers, input, gameState);
    if (rotatedTower) {
      const wasTowerMatched = rotatedTower.isMatched;
      sound.playRotate();
      evaluateWindPuzzle(
        activeLevel.towers,
        rotatedTower,
        gameState,
        player.integrity,
        gameState.currentLevelIndex === LEVELS.length - 1,
        Boolean(activeLevel.exitDoor)
      );
      if (!wasTowerMatched && rotatedTower.isMatched) {
        sound.playWindCorrected();
      }
      if (activeLevel.exitDoor) {
        const allMatched = activeLevel.towers.every((t) => t.isMatched);
        if (allMatched && !activeLevel.exitDoor.isOpen) {
          activeLevel.exitDoor.setOpen(true);
          sound.playDoorOpen();
        }
      }
      if (gameState.state === GAME_STATES.LEVEL_COMPLETE || gameState.state === GAME_STATES.CAMPAIGN_VICTORY) {
        sound.playVictory();
        syncUI();
      } else if (gameState.state === GAME_STATES.GAME_OVER) {
        sound.playGameOver();
      }
    }

    for (const tower of activeLevel.towers) {
      tower.update(dt);
    }
    if (activeLevel.exitDoor) {
      activeLevel.exitDoor.update(dt);
      if (activeLevel.exitDoor.isOpen && activeLevel.exitDoor.isPlayerAtDoor(player)) {
        const isFinal = gameState.currentLevelIndex === LEVELS.length - 1;
        gameState.completeLevel(player.integrity, isFinal);
        sound.playVictory();
        syncUI();
      }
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

function renderTitleBackground() {
  if (!activeLevel) return;
  environment.render(ctx, activeLevel.layout, elapsed);

  for (const tower of activeLevel.towers) {
    tower.render(ctx);
    renderTowerGauge(ctx, tower, elapsed);
  }
  windParticles.render(ctx);
}

function render() {
  if (gameState.state === GAME_STATES.TITLE || !activeLevel) {
    renderTitleBackground();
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
      ctx.lineTo(b.x, a.baseY - 40);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const tower of activeLevel.towers) {
    tower.render(ctx);
    renderTowerGauge(ctx, tower, elapsed);
  }

  activeLevel.exitDoor?.render(ctx);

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
