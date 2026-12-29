/**
 * Core configuration and layout constants for G0535 Granary Anemometer.
 */
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;
export const ASPECT_RATIO = 16 / 9;

/** Clamp frame delta time (seconds) to avoid physics spikes on tab switch. */
export const MAX_DELTA_TIME = 0.05;

export const PALETTE = {
  bgDark: '#10161e',
  bgMid: '#1a2330',
  steelLight: '#8b9bb0',
  steelMid: '#4c5b6e',
  steelDark: '#26303d',
  grainGold: '#d8a648',
  grainAmber: '#b57b28',
  signalGreen: '#4cd97b',
  signalRed: '#e5534b',
  textPrimary: '#eef3f8',
  textMuted: '#9aa8b8',
};
