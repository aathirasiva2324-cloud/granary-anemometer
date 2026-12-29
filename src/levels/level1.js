import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../core/config.js';

/**
 * Level 1: The First Wind
 * Controlled tutorial with 5 non-connected towers, target wind equalization (60 m/s),
 * clear step-by-step tutorial guidance, and balanced move budget (8 moves, min net 3).
 */
export const LEVEL_1_CONFIG = {
  id: 1,
  name: 'Level 1: The First Wind',
  objective: 'Equalize all 5 gauges to 60 m/s',
  moveBudget: 8,
  playerSpawn: { x: 76, y: 564 },
  exitDoor: { x: 1184, y: 544 },
  tutorialHints: [
    '1. Move [A/D or ←/→] & Jump [W/↑/Space] onto catwalks to reach each tower.',
    '2. Near a tower, press [Q] or [E] to align the rotor with the blue intake arrow.',
    '3. Match all 5 gauges to 60 m/s! Exact matches refund +1 move.',
  ],
  layout: {
    silos: [
      { x: 110, y: 210, width: 110, height: 320, fillRatio: 0.78, label: 'SILO A' },
      { x: 350, y: 185, width: 120, height: 345, fillRatio: 0.52, label: 'SILO B' },
      { x: 590, y: 205, width: 115, height: 325, fillRatio: 0.84, label: 'SILO C' },
      { x: 830, y: 190, width: 120, height: 340, fillRatio: 0.41, label: 'SILO D' },
      { x: 1060, y: 215, width: 110, height: 315, fillRatio: 0.67, label: 'SILO E' },
    ],
    chutes: [
      { x1: 165, y1: 564, x2: 245, y2: 610, width: 16 },
      { x1: 410, y1: 564, x2: 495, y2: 610, width: 16 },
      { x1: 648, y1: 564, x2: 725, y2: 610, width: 16 },
      { x1: 890, y1: 564, x2: 965, y2: 610, width: 16 },
      { x1: 1115, y1: 564, x2: 1035, y2: 610, width: 16 },
    ],
    platforms: [
      { x: 0, y: 616, width: CANVAS_WIDTH, height: CANVAS_HEIGHT - 616, isGround: true },
      { x: 130, y: 524, width: 210, height: 18 },
      { x: 430, y: 440, width: 220, height: 18 },
      { x: 740, y: 490, width: 210, height: 18 },
      { x: 980, y: 400, width: 190, height: 18 },
    ],
  },
  towers: [
    { id: 'l1-t1', label: 'T1', x: 220, baseY: 524, height: 118, initialStep: 1, baseWind: 40, gain: 20, chuteAngleDeg: 0, targetWind: 60 },
    { id: 'l1-t2', label: 'T2', x: 390, baseY: 616, height: 130, initialStep: 4, baseWind: 40, gain: 20, chuteAngleDeg: 90, targetWind: 60 },
    { id: 'l1-t3', label: 'T3', x: 540, baseY: 440, height: 118, initialStep: 3, baseWind: 40, gain: 20, chuteAngleDeg: 180, targetWind: 60 },
    { id: 'l1-t4', label: 'T4', x: 845, baseY: 490, height: 118, initialStep: 5, baseWind: 40, gain: 20, chuteAngleDeg: 135, targetWind: 60 },
    { id: 'l1-t5', label: 'T5', x: 1075, baseY: 400, height: 118, initialStep: 7, baseWind: 40, gain: 20, chuteAngleDeg: 225, targetWind: 60 },
  ],
  hazards: [],
};
