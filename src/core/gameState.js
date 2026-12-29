/**
 * Game state constants and state/move-budget manager.
 */
export const GAME_STATES = Object.freeze({
  TITLE: 'TITLE',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_OVER: 'GAME_OVER',
});

export class GameStateManager {
  constructor() {
    this.state = GAME_STATES.TITLE;
    this.currentLevelIndex = 0;
    this.movesMax = 12;
    this.movesRemaining = 12;
    this.movesUsed = 0;
    this.movesRefunded = 0;
    this.statusMessage = 'Align all silo anemometer gauges to target wind speed.';
  }

  /**
   * Initialize state for starting or restarting a level.
   * @param {number} levelIndex
   * @param {number} moveBudget
   */
  startLevel(levelIndex = this.currentLevelIndex, moveBudget = this.movesMax) {
    this.currentLevelIndex = levelIndex;
    this.movesMax = moveBudget;
    this.movesRemaining = moveBudget;
    this.movesUsed = 0;
    this.movesRefunded = 0;
    this.state = GAME_STATES.PLAYING;
    this.statusMessage = 'Use A/D or Arrows to move. P to Pause, R to Restart.';
  }

  /** Toggle between PLAYING and PAUSED states. */
  togglePause() {
    if (this.state === GAME_STATES.PLAYING) {
      this.state = GAME_STATES.PAUSED;
    } else if (this.state === GAME_STATES.PAUSED) {
      this.state = GAME_STATES.PLAYING;
    }
  }

  /** Restart the current level with full move budget. */
  restartLevel() {
    this.startLevel(this.currentLevelIndex, this.movesMax);
  }

  /**
   * Consume one move from the budget.
   * @returns {boolean} True if a move was available and consumed.
   */
  consumeMove() {
    if (this.movesRemaining <= 0) return false;
    this.movesRemaining -= 1;
    this.movesUsed += 1;
    return true;
  }

  /** Refund one move when an exact tower wind-speed match is achieved. */
  refundMove() {
    this.movesRemaining += 1;
    this.movesRefunded += 1;
  }

  /** Transition to LEVEL_COMPLETE. */
  completeLevel() {
    this.state = GAME_STATES.LEVEL_COMPLETE;
  }

  /** Transition to GAME_OVER with optional reason. */
  failLevel(reason = 'Out of moves!') {
    this.statusMessage = reason;
    this.state = GAME_STATES.GAME_OVER;
  }
}
