/**
 * Game state constants, campaign progression, move-budget rules, and scoring manager.
 */
export const GAME_STATES = Object.freeze({
  TITLE: 'TITLE',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_OVER: 'GAME_OVER',
  CAMPAIGN_VICTORY: 'CAMPAIGN_VICTORY',
});

const BEST_SCORE_KEY = 'g0535_granary_best_score';

function loadBestScore() {
  try {
    if (typeof localStorage !== 'undefined') {
      const val = Number(localStorage.getItem(BEST_SCORE_KEY));
      return Number.isFinite(val) && val > 0 ? val : 0;
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return 0;
}

function saveBestScore(score) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(BEST_SCORE_KEY, String(score));
    }
  } catch {
    // Ignore storage access errors
  }
}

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
    this.scoreBeforeLevel = 0;
    this.bestScore = loadBestScore();
    this.totalMovesUsed = 0;
    this.totalMovesRefunded = 0;
    this.level2Unlocked = false;
    this.lastBreakdown = null;
    this.statusMessage = 'Equalize all silo anemometer gauges to target wind speed.';
  }

  /** Reset campaign-wide totals for a fresh run from Level 1. */
  resetCampaign() {
    this.totalScore = 0;
    this.scoreBeforeLevel = 0;
    this.totalMovesUsed = 0;
    this.totalMovesRefunded = 0;
    this.currentLevelIndex = 0;
  }

  /**
   * Initialize state for starting or restarting a level.
   * @param {number} levelIndex
   * @param {number} moveBudget
   * @param {boolean} [isRetry=false]
   */
  startLevel(levelIndex = this.currentLevelIndex, moveBudget = this.movesMax, isRetry = false) {
    if (isRetry) {
      // Restore score to pre-level baseline so retries cannot farm points
      this.totalScore = this.scoreBeforeLevel;
    } else {
      this.scoreBeforeLevel = this.totalScore;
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

  /** Transition back to TITLE screen. */
  returnToTitle() {
    this.state = GAME_STATES.TITLE;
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
    this.startLevel(this.currentLevelIndex, this.movesMax, true);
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
   * Compute level score breakdown and transition to LEVEL_COMPLETE or CAMPAIGN_VICTORY.
   * @param {number} [playerIntegrity=3]
   * @param {boolean} [isFinalLevel=false]
   */
  completeLevel(playerIntegrity = 3, isFinalLevel = false) {
    const baseBonus = (this.currentLevelIndex + 1) * 1000;
    const efficiencyBonus = this.movesRemaining * 150;
    const refundBonus = this.movesRefunded * 100;
    const safetyBonus = Math.max(0, playerIntegrity) * 200;

    this.levelScore = baseBonus + efficiencyBonus + refundBonus + safetyBonus;
    this.totalScore += this.levelScore;
    this.totalMovesUsed += this.movesUsed;
    this.totalMovesRefunded += this.movesRefunded;

    if (this.currentLevelIndex === 0) {
      this.level2Unlocked = true;
    }

    if (this.totalScore > this.bestScore) {
      this.bestScore = this.totalScore;
      saveBestScore(this.bestScore);
    }

    this.lastBreakdown = {
      baseBonus,
      efficiencyBonus,
      refundBonus,
      safetyBonus,
      levelScore: this.levelScore,
      totalScore: this.totalScore,
      bestScore: this.bestScore,
    };
    this.state = isFinalLevel ? GAME_STATES.CAMPAIGN_VICTORY : GAME_STATES.LEVEL_COMPLETE;
  }

  /** Transition to GAME_OVER with explicit failure reason. */
  failLevel(reason = 'Out of moves!') {
    this.statusMessage = reason;
    this.state = GAME_STATES.GAME_OVER;
  }
}
