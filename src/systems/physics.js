import { CANVAS_WIDTH } from '../core/config.js';

export const PHYSICS = Object.freeze({
  GRAVITY: 1550,
  JUMP_CUT_GRAVITY_MULT: 1.85,
  MAX_FALL_SPEED: 780,
  JUMP_VELOCITY: -580,
  COYOTE_TIME: 0.09,
  JUMP_BUFFER_TIME: 0.1,
  RECOVERY_INVULN_TIME: 1.5,
  STAGE_MARGIN: 24,
  HUD_TOP_Y: 54,
});

/**
 * Axis-aligned bounding box overlap check.
 * @param {{x:number, y:number, width:number, height:number}} a
 * @param {{x:number, y:number, width:number, height:number}} b
 */
export function aabbIntersects(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

/**
 * Resolve vertical platform landings and stage boundary clamping for an entity.
 * Elevated catwalks act as one-way platforms (land from above); ground slabs are solid.
 * @param {{x:number, y:number, width:number, height:number, vx:number, vy:number, isGrounded:boolean}} entity
 * @param {Array<{x:number, y:number, width:number, height:number, isGround?:boolean}>} platforms
 * @param {number} prevY
 */
export function resolvePlatformCollisions(entity, platforms, prevY) {
  entity.isGrounded = false;
  const prevBottom = prevY + entity.height;
  const currBottom = entity.y + entity.height;

  for (const p of platforms) {
    const horizontalOverlap =
      entity.x + entity.width > p.x + 2 && entity.x < p.x + p.width - 2;
    if (!horizontalOverlap) continue;

    if (p.isGround) {
      if (currBottom >= p.y && entity.vy >= 0) {
        entity.y = p.y - entity.height;
        entity.vy = 0;
        entity.isGrounded = true;
      }
      continue;
    }

    // Elevated catwalk: land cleanly when descending onto top surface
    if (entity.vy >= 0 && prevBottom <= p.y + 8 && currBottom >= p.y) {
      entity.y = p.y - entity.height;
      entity.vy = 0;
      entity.isGrounded = true;
    }
  }

  // Clamp horizontal bounds
  if (entity.x < PHYSICS.STAGE_MARGIN) {
    entity.x = PHYSICS.STAGE_MARGIN;
    entity.vx = 0;
  } else if (entity.x + entity.width > CANVAS_WIDTH - PHYSICS.STAGE_MARGIN) {
    entity.x = CANVAS_WIDTH - PHYSICS.STAGE_MARGIN - entity.width;
    entity.vx = 0;
  }

  // Prevent jumping above HUD bar
  if (entity.y < PHYSICS.HUD_TOP_Y) {
    entity.y = PHYSICS.HUD_TOP_Y;
    if (entity.vy < 0) entity.vy = 0;
  }
}
