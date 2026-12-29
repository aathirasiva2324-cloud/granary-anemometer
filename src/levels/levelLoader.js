import { AnemometerTower } from '../entities/tower.js';
import { CloggedAugerHopper } from '../entities/hopperHazard.js';
import { ExitDoor } from '../entities/exitDoor.js';
import { validatePuzzleSolvability } from '../systems/windPuzzle.js';

/**
 * Instantiate towers, hazards, exit door, layout, and validated puzzle metadata for a level config.
 * @param {import('./level1.js').LEVEL_1_CONFIG} config
 */
export function loadLevel(config) {
  const towers = config.towers.map((t) => new AnemometerTower(t));
  const hazards = (config.hazards || []).map((h) => new CloggedAugerHopper(h));
  const exitDoor = config.exitDoor ? new ExitDoor(config.exitDoor) : null;
  const solvability = validatePuzzleSolvability(towers, config.moveBudget);

  if (!solvability.solvable) {
    throw new Error(`Level "${config.name}" is not solvable within moveBudget=${config.moveBudget}`);
  }

  return {
    config,
    layout: config.layout,
    towers,
    hazards,
    exitDoor,
    playerSpawn: { ...config.playerSpawn },
    solvability,
  };
}
