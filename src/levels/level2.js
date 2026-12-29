import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../core/config.js';

/**
 * Level 2: The Grain Challenge
 * Harder puzzle with multi-tier staggered layout, stricter move budget (15 moves, min net 13),
 * distinct target wind speed (64 m/s), and moving clogged auger hopper hazards.
 */
export const LEVEL_2_CONFIG = {
  id: 2,
  name: 'Level 2: The Grain Challenge',
  objective: 'Equalize all 5 gauges to 64 m/s (Avoid hoppers!)',
  moveBudget: 15,
  playerSpawn: { x: 64, y: 564 },
  exitDoor: { x: 1184, y: 544 },
  tutorialHints: [],
  layout: {
    silos: [
      { x: 90, y: 195, width: 105, height: 335, fillRatio: 0.9, label: 'SILO 1' },
      { x: 320, y: 210, width: 115, height: 320, fillRatio: 0.36, label: 'SILO 2' },
      { x: 565, y: 180, width: 120, height: 350, fillRatio: 0.72, label: 'SILO 3' },
      { x: 815, y: 200, width: 110, height: 330, fillRatio: 0.58, label: 'SILO 4' },
      { x: 1065, y: 190, width: 115, height: 340, fillRatio: 0.85, label: 'SILO 5' },
    ],
    chutes: [
      { x1: 142, y1: 564, x2: 225, y2: 612, width: 16 },
      { x1: 378, y1: 564, x2: 455, y2: 612, width: 16 },
      { x1: 625, y1: 564, x2: 710, y2: 612, width: 16 },
      { x1: 870, y1: 564, x2: 950, y2: 612, width: 16 },
      { x1: 1122, y1: 564, x2: 1030, y2: 612, width: 16 },
    ],
    platforms: [
      { x: 0, y: 616, width: CANVAS_WIDTH, height: CANVAS_HEIGHT - 616, isGround: true },
      { x: 110, y: 524, width: 190, height: 18 },
      { x: 290, y: 432, width: 180, height: 18 },
      { x: 480, y: 480, width: 250, height: 18 },
      { x: 760, y: 390, width: 200, height: 18 },
      { x: 1000, y: 520, width: 210, height: 18 },
      { x: 960, y: 300, width: 190, height: 18 },
    ],
  },
  towers: [
    { id: 'l2-t1', label: 'T1', x: 200, baseY: 524, height: 114, initialStep: 3, baseWind: 40, gain: 24, chuteAngleDeg: 0, targetWind: 64 },
    { id: 'l2-t2', label: 'T2', x: 380, baseY: 432, height: 114, initialStep: 6, baseWind: 40, gain: 24, chuteAngleDeg: 90, targetWind: 64 },
    { id: 'l2-t3', label: 'T3', x: 605, baseY: 480, height: 114, initialStep: 1, baseWind: 40, gain: 24, chuteAngleDeg: 180, targetWind: 64 },
    { id: 'l2-t4', label: 'T4', x: 860, baseY: 390, height: 114, initialStep: 7, baseWind: 40, gain: 24, chuteAngleDeg: 135, targetWind: 64 },
    { id: 'l2-t5', label: 'T5', x: 1055, baseY: 300, height: 110, initialStep: 2, baseWind: 40, gain: 24, chuteAngleDeg: 270, targetWind: 64 },
  ],
  hazards: [
    { x: 290, y: 580, minX: 250, maxX: 560, speed: 130, direction: 1 },
    { x: 520, y: 444, minX: 485, maxX: 725, speed: 105, direction: -1 },
    { x: 810, y: 580, minX: 740, maxX: 1110, speed: 150, direction: 1 },
  ],
};
