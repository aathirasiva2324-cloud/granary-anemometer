import { ROTOR_STEPS } from '../entities/rotor.js';

/**
 * Compute deterministic wind speed for a non-connected anemometer tower
 * based on its chute intake angle, base draft, gain, and current rotor angle.
 *
 * @param {import('../entities/tower.js').AnemometerTower} tower
 * @returns {number}
 */
export function calculateTowerWindSpeed(tower) {
  const rotorDeg = tower.rotor.getAngleDegrees();
  const deltaRad = ((rotorDeg - tower.chuteAngleDeg) * Math.PI) / 180;
  return Math.round(tower.baseWind + tower.gain * Math.cos(deltaRad));
}

/**
 * Compute wind speed for a tower at an arbitrary discrete step (0..7).
 * @param {import('../entities/tower.js').AnemometerTower} tower
 * @param {number} stepIndex
 * @returns {number}
 */
export function windSpeedAtStep(tower, stepIndex) {
  const deg = (((stepIndex % ROTOR_STEPS) + ROTOR_STEPS) % ROTOR_STEPS) * (360 / ROTOR_STEPS);
  const deltaRad = ((deg - tower.chuteAngleDeg) * Math.PI) / 180;
  return Math.round(tower.baseWind + tower.gain * Math.cos(deltaRad));
}

/**
 * Find the minimum number of discrete 45-degree rotations needed
 * for a tower to reach its targetWind from its current step.
 * Returns Infinity if targetWind is unreachable.
 *
 * @param {import('../entities/tower.js').AnemometerTower} tower
 * @returns {number}
 */
export function minMovesToMatch(tower) {
  let best = Infinity;
  for (let step = 0; step < ROTOR_STEPS; step++) {
    if (windSpeedAtStep(tower, step) === tower.targetWind) {
      const diff = Math.abs(step - tower.rotor.stepIndex);
      const dist = Math.min(diff, ROTOR_STEPS - diff);
      if (dist < best) best = dist;
    }
  }
  return best;
}

/**
 * Verify that a level's tower configuration is deterministically solvable
 * within the given move budget (accounting for exact-match 1-move refunds).
 *
 * @param {import('../entities/tower.js').AnemometerTower[]} towers
 * @param {number} moveBudget
 * @returns {{ solvable: boolean, minNetMoves: number, minRawMoves: number }}
 */
export function validatePuzzleSolvability(towers, moveBudget) {
  let minRawMoves = 0;
  let refunds = 0;

  for (const tower of towers) {
    const d = minMovesToMatch(tower);
    if (!Number.isFinite(d)) {
      return { solvable: false, minNetMoves: Infinity, minRawMoves: Infinity };
    }
    if (d > 0) {
      minRawMoves += d;
      refunds += 1;
    }
  }

  const minNetMoves = Math.max(0, minRawMoves - refunds);
  // Need at least 1 move available on the final step before its refund
  const solvable = moveBudget >= minNetMoves + (refunds > 0 ? 1 : 0) || minRawMoves === 0;
  return { solvable, minNetMoves, minRawMoves };
}

/**
 * Evaluate all towers, update wind speeds and match states,
 * apply exact-match refund (once per tower), and check win/loss conditions.
 *
 * @param {import('../entities/tower.js').AnemometerTower[]} towers
 * @param {import('../entities/tower.js').AnemometerTower | null} rotatedTower
 * @param {import('../core/gameState.js').GameStateManager} gameState
 */
export function evaluateWindPuzzle(towers, rotatedTower, gameState) {
  for (const tower of towers) {
    tower.currentWind = calculateTowerWindSpeed(tower);
    tower.isMatched = tower.currentWind === tower.targetWind;
  }

  if (rotatedTower && rotatedTower.isMatched && !rotatedTower.refundClaimed) {
    rotatedTower.refundClaimed = true;
    gameState.refundMove();
    gameState.statusMessage = `${rotatedTower.label} exact match (${rotatedTower.targetWind} m/s)! +1 move refunded.`;
  }

  const allMatched = towers.length > 0 && towers.every((t) => t.isMatched);
  if (allMatched) {
    gameState.statusMessage = 'All silo anemometer gauges equalized!';
    gameState.completeLevel();
    return;
  }

  if (gameState.movesRemaining <= 0) {
    gameState.failLevel('Out of moves! Press R to restart.');
  }
}
