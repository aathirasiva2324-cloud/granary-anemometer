/**
 * Manages tower proximity selection, controlled rotor angle adjustments,
 * and move budget consumption.
 */
export class TowerInteractionSystem {
  constructor() {
    this.selectedTower = null;
  }

  /**
   * Update which tower is currently in range and selected, and process Q/E rotation input.
   * @param {import('../entities/player.js').Player} player
   * @param {import('../entities/tower.js').AnemometerTower[]} towers
   * @param {import('../core/input.js').InputManager} input
   * @param {import('../core/gameState.js').GameStateManager} gameState
   * @returns {{ rotatedTower: import('../entities/tower.js').AnemometerTower | null }}
   */
  update(player, towers, input, gameState) {
    let nearest = null;
    let bestDist = Infinity;

    for (const tower of towers) {
      tower.isInRange = tower.isPlayerInRange(player);
      tower.isSelected = false;

      if (tower.isInRange) {
        const d = tower.distanceToPlayer(player);
        if (d < bestDist) {
          bestDist = d;
          nearest = tower;
        }
      }
    }

    this.selectedTower = nearest;
    if (nearest) {
      nearest.isSelected = true;
    }

    let rotatedTower = null;
    if (nearest && (input.rotateCCWPressed || input.rotateCWPressed)) {
      if (gameState.consumeMove()) {
        const delta = input.rotateCWPressed ? 1 : -1;
        nearest.rotor.rotateStep(delta);
        nearest.triggerInteractFeedback(delta);
        rotatedTower = nearest;
      } else {
        gameState.failLevel('Out of moves! Press R to restart.');
      }
    }

    return { rotatedTower };
  }
}
