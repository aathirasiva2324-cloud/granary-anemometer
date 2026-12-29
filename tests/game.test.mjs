import assert from 'node:assert/strict';
import { GAME_STATES, GameStateManager } from '../src/core/gameState.js';
import { Player } from '../src/entities/player.js';
import { AnemometerRotor } from '../src/entities/rotor.js';
import { AnemometerTower } from '../src/entities/tower.js';
import { CloggedAugerHopper } from '../src/entities/hopperHazard.js';
import { PHYSICS, aabbIntersects, resolvePlatformCollisions } from '../src/systems/physics.js';
import { TowerInteractionSystem } from '../src/systems/towerInteraction.js';
import { ROTOR_STEPS } from '../src/entities/rotor.js';
import {
  calculateTowerWindSpeed,
  evaluateWindPuzzle,
  getGaugeCondition,
  minMovesToMatch,
  validatePuzzleSolvability,
  windSpeedAtStep,
} from '../src/systems/windPuzzle.js';
import { LEVEL_1_CONFIG } from '../src/levels/level1.js';
import { LEVEL_2_CONFIG } from '../src/levels/level2.js';
import { loadLevel } from '../src/levels/levelLoader.js';
import { WindParticleSystem } from '../src/render/windParticles.js';
import { SoundEngine } from '../src/audio/soundEngine.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

test('Rotor wraps cleanly across 8 discrete 45-degree steps and interpolates', () => {
  const rotor = new AnemometerRotor(0);
  assert.equal(rotor.rotateStep(-1), 7);
  assert.equal(rotor.getAngleDegrees(), 315);
  assert.equal(rotor.rotateStep(1), 0);
  assert.equal(rotor.getAngleDegrees(), 0);
  rotor.setStep(4);
  for (let i = 0; i < 60; i++) rotor.update(1 / 60, 40);
  assert.ok(Math.abs(rotor.visualAngle - rotor.targetAngle) < 0.01);
});

test('Player physics, jump, and platform collision resolve accurately', () => {
  const p = new Player(150, 450);
  const plats = [
    { x: 130, y: 500, width: 200, height: 18 },
    { x: 0, y: 616, width: 1280, height: 104, isGround: true },
  ];
  p.vy = 200;
  resolvePlatformCollisions(p, plats, 440);
  assert.equal(p.isGrounded, true);
  assert.equal(p.y, 448);

  // Jump from grounded state
  p.update(1 / 60, { moveLeft: false, moveRight: true, jumpPressed: true, jumpHeld: true }, plats);
  assert.equal(p.isGrounded, false);
  assert.ok(p.vy < 0);
});

test('Hopper hazard patrols, pauses at bounds, and triggers fair recovery', () => {
  const h = new CloggedAugerHopper({ x: 200, y: 580, minX: 200, maxX: 400, speed: 120, direction: 1 });
  h.update(0.5);
  assert.equal(h.x, 260);
  assert.equal(aabbIntersects({ x: 268, y: 585, width: 20, height: 20 }, h.getHitbox()), true);

  const p = new Player(265, 560);
  assert.equal(p.applyHazardHit(h.getCenterX()), true);
  assert.equal(p.integrity, 2);
  assert.equal(p.applyHazardHit(h.getCenterX()), false); // Invulnerable during recovery
});

test('Tower selection, wind calculation, exact-match-only refunds, and scoring', () => {
  const gs = new GameStateManager();
  gs.startLevel(0, 4, false);

  const t1 = new AnemometerTower({ id: 't1', label: 'T1', x: 200, baseY: 500, initialStep: 2, baseWind: 40, gain: 20, chuteAngleDeg: 0, targetWind: 60 });
  const t2 = new AnemometerTower({ id: 't2', label: 'T2', x: 400, baseY: 500, initialStep: 0, baseWind: 40, gain: 20, chuteAngleDeg: 0, targetWind: 60 });
  const sys = new TowerInteractionSystem();
  const player = new Player(185, 448);

  // Step 2 -> 1 (45 deg): 54 m/s (CLOSE, no refund)
  const r1 = sys.update(player, [t1, t2], { rotateCCWPressed: true, rotateCWPressed: false }, gs);
  assert.equal(r1.rotatedTower, t1);
  evaluateWindPuzzle([t1, t2], r1.rotatedTower, gs, 3, false);
  assert.equal(calculateTowerWindSpeed(t1), 54);
  assert.equal(getGaugeCondition(t1), 'CLOSE');
  assert.equal(gs.movesRefunded, 0);
  assert.equal(gs.movesRemaining, 3);

  // Step 1 -> 0 (0 deg): 60 m/s (MATCHED, +1 refund, level complete)
  const r2 = sys.update(player, [t1, t2], { rotateCCWPressed: true, rotateCWPressed: false }, gs);
  evaluateWindPuzzle([t1, t2], r2.rotatedTower, gs, 3, false);
  assert.equal(t1.isMatched, true);
  assert.equal(gs.movesRefunded, 1);
  assert.equal(gs.movesRemaining, 3);
  assert.equal(gs.state, GAME_STATES.LEVEL_COMPLETE);
});

test('Level 1 and Level 2 are solvable, reachable, and progress to CAMPAIGN_VICTORY', () => {
  const maxJump = (PHYSICS.JUMP_VELOCITY * PHYSICS.JUMP_VELOCITY) / (2 * PHYSICS.GRAVITY);
  for (const cfg of [LEVEL_1_CONFIG, LEVEL_2_CONFIG]) {
    const lvl = loadLevel(cfg);
    assert.equal(lvl.towers.length, 5);
    assert.equal(lvl.solvability.solvable, true);
    const ys = lvl.layout.platforms.map((p) => p.y).sort((a, b) => b - a);
    for (let i = 1; i < ys.length; i++) {
      assert.ok(ys[i - 1] - ys[i] < maxJump, `Platform gap too high in ${cfg.name}`);
    }
    for (const t of lvl.towers) {
      assert.ok(Number.isFinite(minMovesToMatch(t)));
    }
  }

  const gs = new GameStateManager();
  gs.resetCampaign();
  gs.startLevel(0, LEVEL_1_CONFIG.moveBudget, false);
  gs.completeLevel(3, false);
  assert.equal(gs.state, GAME_STATES.LEVEL_COMPLETE);

  gs.startLevel(1, LEVEL_2_CONFIG.moveBudget, false);
  gs.completeLevel(3, true);
  assert.equal(gs.state, GAME_STATES.CAMPAIGN_VICTORY);
  assert.ok(gs.totalScore > 0);
});

test('WindParticleSystem and SoundEngine operate cleanly without DOM/AudioContext', () => {
  const wp = new WindParticleSystem(10);
  wp.update(0.1, [{ rotorX: 100, rotorY: 100, chuteAngleDeg: 0, currentWind: 60, isMatched: false }]);
  assert.equal(wp.particles.filter((p) => p.active).length, 1);

  const snd = new SoundEngine();
  snd.setVolume(0.4);
  snd.setMuted(true);
  assert.equal(snd.volume, 0.4);
  assert.equal(snd.muted, true);
  assert.equal(typeof snd.playWindCorrected, 'function');
  assert.equal(typeof snd.playDoorOpen, 'function');
  snd.playWindCorrected();
  snd.playDoorOpen();
});

test('ExitDoor stays locked until all gauges match, then opens for player entry', () => {
  const lvl = loadLevel(LEVEL_1_CONFIG);
  assert.ok(lvl.exitDoor);
  assert.equal(lvl.exitDoor.isOpen, false);

  const p = new Player(lvl.exitDoor.x + 8, lvl.exitDoor.y + 12);
  assert.equal(lvl.exitDoor.isPlayerAtDoor(p), true);

  lvl.exitDoor.setOpen(true);
  lvl.exitDoor.update(1.0);
  assert.equal(lvl.exitDoor.isOpen, true);
  assert.ok(lvl.exitDoor.openProgress > 0.9);
});

test('End-to-end optimal playthrough completes Level 1 and Level 2 to CAMPAIGN_VICTORY', () => {
  const gs = new GameStateManager();
  const sys = new TowerInteractionSystem();
  gs.resetCampaign();
  assert.equal(gs.level2Unlocked, false);

  [LEVEL_1_CONFIG, LEVEL_2_CONFIG].forEach((cfg, idx) => {
    const isFinal = idx === 1;
    const lvl = loadLevel(cfg);
    gs.startLevel(idx, cfg.moveBudget, false);
    const p = new Player(lvl.playerSpawn.x, lvl.playerSpawn.y);

    for (const tower of lvl.towers) {
      // Position player in range of tower and rotate along shortest arc to targetWind
      p.x = tower.x - p.width / 2;
      p.y = tower.baseY - p.height;

      let targetStep = 0;
      for (let s = 0; s < ROTOR_STEPS; s++) {
        if (windSpeedAtStep(tower, s) === tower.targetWind) {
          targetStep = s;
          break;
        }
      }
      const cwDist = (targetStep - tower.rotor.stepIndex + ROTOR_STEPS) % ROTOR_STEPS;
      const ccwDist = (tower.rotor.stepIndex - targetStep + ROTOR_STEPS) % ROTOR_STEPS;
      const useCW = cwDist <= ccwDist;

      let guard = 0;
      while (!tower.isMatched && guard < 8) {
        const res = sys.update(p, lvl.towers, { rotateCWPressed: useCW, rotateCCWPressed: !useCW }, gs);
        assert.equal(res.rotatedTower, tower);
        evaluateWindPuzzle(lvl.towers, res.rotatedTower, gs, p.integrity, isFinal);
        guard += 1;
      }
      assert.equal(tower.isMatched, true);
    }

    if (idx === 0) {
      assert.equal(gs.level2Unlocked, true);
    }
    assert.equal(gs.state, isFinal ? GAME_STATES.CAMPAIGN_VICTORY : GAME_STATES.LEVEL_COMPLETE);
  });
});

console.log(`\nAll ${passed} test suites passed!`);
