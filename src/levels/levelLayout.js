import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../core/config.js';

/**
 * Default industrial grain-elevator structural layout for environment rendering
 * and upcoming platform physics.
 */
export const DEFAULT_GRANARY_LAYOUT = {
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
    { x: 130, y: 496, width: 210, height: 18 },
    { x: 430, y: 430, width: 220, height: 18 },
    { x: 740, y: 490, width: 210, height: 18 },
    { x: 980, y: 390, width: 190, height: 18 },
  ],
};
