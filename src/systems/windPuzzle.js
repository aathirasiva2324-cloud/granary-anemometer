import { ROTOR_STEPS } from '../entities/rotor.js';

/**
 * Compute deterministic wind speed for a non-connected tower at a discrete step (0..7).
 * @param {{ baseWind: number, gain: number, chuteAngleDeg: number }} tower
 * @param {number} stepIndex
 * @returns {number}
 */
export function windSpeedAtStep(tower, stepIndex) {
  const deg = (((stepIndex % ROTOR_STEPS) + ROTOR_STEPS) % ROTOR_STEPS) * (360 / ROTOR_STEPS);
  const deltaRad = ((deg - tower.chuteAngleDeg) * Math.PI) / 180;
  return Math.round(tower.baseWind + tower.gain * Math.cos(deltaRad));
}

/**
 * Compute deterministic wind speed for a non-connected anemometer tower
 * at its current rotor step.
 * @param {import('../entities/tower.js').AnemometerTower} tower
 * @returns {number}
 */
export function calculateTowerWindSpeed(tower) {
  return windSpeedAtStep(tower, tower.rotor.stepIndex);
}

/**
 * Classify a tower's gauge condition relative to its target wind speed.
 * @param {{ currentWind: number, targetWind: number }} tower
 * @returns {'MATCHED' | 'CLOSE' | 'LOW' | 'HIGH'}
 */
export function getGaugeCondition(tower) {
  const diff = tower.currentWind - tower.targetWind;
  if (diff === 0) return 'MATCHED';
  if (Math.abs(diff) <= 6) return 'CLOSE';
  return diff < 0 ? 'LOW' : 'HIGH';
}

/**
 * Compute equalization spread across all non-connected towers.
 * @param {Array<{ currentWind: number, isMatched: boolean }>} towers
 */
export function getEqualizationSpread(towers) {
  if (towers.length === 0) {
    return { minWind: 0, maxWind: 0, spread: 0, matchedCount: 0 };
  }
  let minWind = Infinity;
  let maxWind = -Infinity;
  let matchedCount = 0;
  for (const t of towers) {
    if (t.currentWind < minWind) minWind = t.currentWind;
    if (t.currentWind > maxWind) maxWind = t.currentWind;
    if (t.isMatched) matchedCount += 1;
  }
  return { minWind, maxWind, spread: maxWind - minWind, matchedCount };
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
 * within the given move budget by simulating optimal shortest-first tower ordering
 * with exact-match +1 move refunds.
 *
 * @param {import('../entities/tower.js').AnemometerTower[]} towers
 * @param {number} moveBudget
 * @returns {{ solvable: boolean, minNetMoves: number, minRawMoves: number }}
 */
export function validatePuzzleSolvability(towers, moveBudget) {
  const distances = [];
  let minRawMoves = 0;

  for (const tower of towers) {
    const d = minMovesToMatch(tower);
    if (!Number.isFinite(d)) {
      return { solvable: false, minNetMoves: Infinity, minRawMoves: Infinity };
    }
    if (d > 0) {
      distances.push(d);
      minRawMoves += d;
    }
  }

  // Solve shortest-distance towers first to bank refunds early
  distances.sort((a, b) => a - b);
  let remaining = moveBudget;
  for (const d of distances) {
    if (remaining < d) {
      return { solvable: false, minNetMoves: Math.max(0, minRawMoves - distances.length), minRawMoves };
    }
    remaining = remaining - d + 1; // +1 exact-match refund
  }

  const minNetMoves = Math.max(0, minRawMoves - distances.length);
  return { solvable: true, minNetMoves, minRawMoves };
}

/**
 * Evaluate all towers, update wind speeds and match states,
 * apply exact-match refund (once per tower), and check win/loss conditions.
 *
 * @param {import('../entities/tower.js').AnemometerTower[]} towers
 * @param {import('../entities/tower.js').AnemometerTower | null} rotatedTower
 * @param {import('../core/gameState.js').GameStateManager} gameState
 * @param {number} [playerIntegrity=3]
 * @param {boolean} [isFinalLevel=false]
 * @param {boolean} [deferToExitDoor=false]
 */
export function evaluateWindPuzzle(
  towers,
  rotatedTower,
  gameState,
  playerIntegrity = 3,
  isFinalLevel = false,
  deferToExitDoor = false
) {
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
    if (deferToExitDoor) {
      gameState.statusMessage = 'All gauges equalized! Walk to the open EXIT door!';
    } else {
      gameState.statusMessage = 'All silo anemometer gauges equalized!';
      gameState.completeLevel(playerIntegrity, isFinalLevel);
    }
    return;
  }

  if (gameState.movesRemaining <= 0) {
    gameState.failLevel('Out of moves before equalizing all gauges! Press R to restart.');
  }
}
