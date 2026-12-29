/**
 * Game state constants, move-budget rules, hazard tracking, and scoring manager.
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
    this.hazardHits = 0;
    this.levelScore = 0;
    this.totalScore = 0;
    this.lastBreakdown = null;
    this.statusMessage = 'Equalize all silo anemometer gauges to target wind speed.';
  }

  /**
   * Initialize state for starting or restarting a level.
   * @param {number} levelIndex
   * @param {number} moveBudget
   */
  startLevel(levelIndex = this.currentLevelIndex, moveBudget = this.movesMax) {
    if (levelIndex === 0 && this.state === GAME_STATES.TITLE) {
      this.totalScore = 0;
    }
    this.currentLevelIndex = levelIndex;
    this.movesMax = moveBudget;
    this.movesRemaining = moveBudget;
    this.movesUsed = 0;
    this.movesRefunded = 0;
    this.hazardHits = 0;
    this.levelScore = 0;
    this.lastBreakdown = null;
    this.state = GAME_STATES.PLAYING;
    this.statusMessage = 'Approach any tower and press Q/E to align rotor.';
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

  /**
   * Record a non-fatal clogged auger hopper hit and update status feedback.
   * @param {number} remainingIntegrity
   */
  recordHazardHit(remainingIntegrity) {
    this.hazardHits += 1;
    this.statusMessage = `Clogged auger impact! Safety integrity: ${remainingIntegrity}/3`;
  }

  /**
   * Compute level score breakdown and transition to LEVEL_COMPLETE.
   * @param {number} [playerIntegrity=3]
   */
  completeLevel(playerIntegrity = 3) {
    const baseBonus = (this.currentLevelIndex + 1) * 1000;
    const efficiencyBonus = this.movesRemaining * 150;
    const refundBonus = this.movesRefunded * 100;
    const safetyBonus = Math.max(0, playerIntegrity) * 200;

    this.levelScore = baseBonus + efficiencyBonus + refundBonus + safetyBonus;
    this.totalScore += this.levelScore;
    this.lastBreakdown = {
      baseBonus,
      efficiencyBonus,
      refundBonus,
      safetyBonus,
      levelScore: this.levelScore,
      totalScore: this.totalScore,
    };
    this.state = GAME_STATES.LEVEL_COMPLETE;
  }

  /** Transition to GAME_OVER with explicit failure reason. */
  failLevel(reason = 'Out of moves!') {
    this.statusMessage = reason;
    this.state = GAME_STATES.GAME_OVER;
  }
}
