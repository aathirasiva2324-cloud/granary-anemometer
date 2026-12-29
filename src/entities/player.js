import { PALETTE } from '../core/config.js';
import { PHYSICS, resolvePlatformCollisions } from '../systems/physics.js';

/**
 * Player character entity with gravity, variable-height jumping, coyote time,
 * jump buffering, platform collision resolution, and fair hazard recovery.
 */
export class Player {
  /**
   * @param {number} x
   * @param {number} y
   */
  constructor(x = 120, y = 564) {
    this.spawnX = x;
    this.spawnY = y;
    this.x = x;
    this.y = y;
    this.width = 34;
    this.height = 52;
    this.vx = 0;
    this.vy = 0;
    this.moveSpeed = 300;
    this.facing = 1; // 1 = right, -1 = left
    this.isGrounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.animTime = 0;

    // Fair recovery & safety integrity
    this.maxIntegrity = 3;
    this.integrity = this.maxIntegrity;
    this.invulnerableTimer = 0;
    this.knockbackTimer = 0;
  }

  /** Reset player to spawn point with full integrity. */
  reset(x = this.spawnX, y = this.spawnY) {
    this.spawnX = x;
    this.spawnY = y;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.isGrounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.animTime = 0;
    this.integrity = this.maxIntegrity;
    this.invulnerableTimer = 0;
    this.knockbackTimer = 0;
  }

  /** Slightly inset hitbox for fair hazard collision detection. */
  getHitbox() {
    return {
      x: this.x + 5,
      y: this.y + 4,
      width: this.width - 10,
      height: this.height - 6,
    };
  }

  /**
   * Apply fair knockback and recovery invulnerability on hazard contact.
   * @param {number} hazardCenterX
   * @returns {boolean} True if hit was registered (false if currently invulnerable).
   */
  applyHazardHit(hazardCenterX) {
    if (this.invulnerableTimer > 0) return false;

    this.integrity = Math.max(0, this.integrity - 1);
    this.invulnerableTimer = PHYSICS.RECOVERY_INVULN_TIME;
    this.knockbackTimer = 0.22;

    const playerCenterX = this.x + this.width / 2;
    const pushDir = playerCenterX >= hazardCenterX ? 1 : -1;
    this.vx = pushDir * 240;
    this.vy = -340;
    this.isGrounded = false;
    return true;
  }

  /**
   * Update player physics, jump buffering, variable jump height, gravity, and platform collisions.
   * @param {number} dt
   * @param {import('../core/input.js').InputManager} input
   * @param {Array<{x:number, y:number, width:number, height:number, isGround?:boolean}>} platforms
   */
  update(dt, input, platforms = []) {
    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer = Math.max(0, this.invulnerableTimer - dt);
    }
    if (this.knockbackTimer > 0) {
      this.knockbackTimer = Math.max(0, this.knockbackTimer - dt);
    }

    if (this.knockbackTimer <= 0) {
      let dir = 0;
      if (input.moveLeft) dir -= 1;
      if (input.moveRight) dir += 1;

      const targetVx = dir * this.moveSpeed;
      const accel = this.isGrounded ? 2600 : 1850;
      if (this.vx < targetVx) {
        this.vx = Math.min(targetVx, this.vx + accel * dt);
      } else if (this.vx > targetVx) {
        this.vx = Math.max(targetVx, this.vx - accel * dt);
      }

      if (dir !== 0) {
        this.facing = dir;
        if (this.isGrounded) {
          this.animTime += dt * 10;
        }
      } else {
        this.animTime = 0;
      }
    }

    // Coyote time & jump buffer for responsive platforming
    if (this.isGrounded) {
      this.coyoteTimer = PHYSICS.COYOTE_TIME;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (input.jumpPressed) {
      this.jumpBufferTimer = PHYSICS.JUMP_BUFFER_TIME;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0 && this.knockbackTimer <= 0) {
      this.vy = PHYSICS.JUMP_VELOCITY;
      this.isGrounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
    }

    // Gravity with variable jump height (short-hop when jump is released early)
    const gravMult =
      this.vy < -140 && !input.jumpHeld && this.knockbackTimer <= 0
        ? PHYSICS.JUMP_CUT_GRAVITY_MULT
        : 1;
    this.vy = Math.min(PHYSICS.MAX_FALL_SPEED, this.vy + PHYSICS.GRAVITY * gravMult * dt);

    // Integrate position and resolve platform collisions
    const prevY = this.y;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    resolvePlatformCollisions(this, platforms, prevY);
  }

  /**
   * Render player technician silhouette on canvas.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    // Blink during recovery invulnerability frames
    if (this.invulnerableTimer > 0 && Math.floor(this.invulnerableTimer * 14) % 2 === 0) {
      return;
    }

    const cx = this.x + this.width / 2;
    const stride = this.isGrounded && Math.abs(this.vx) > 20 ? Math.sin(this.animTime) * 4 : 0;

    ctx.save();
    // Boots & legs
    ctx.fillStyle = '#1f2933';
    ctx.fillRect(this.x + 5, this.y + 36 + stride * 0.5, 9, 16 - stride * 0.5);
    ctx.fillRect(this.x + 20, this.y + 36 - stride * 0.5, 9, 16 + stride * 0.5);

    // Industrial jumpsuit torso
    ctx.fillStyle = '#3b6e8c';
    ctx.fillRect(this.x + 4, this.y + 16, this.width - 8, 22);

    // Safety vest stripe
    ctx.fillStyle = PALETTE.grainGold;
    ctx.fillRect(this.x + 4, this.y + 23, this.width - 8, 5);

    // Head
    ctx.fillStyle = '#e2c09d';
    ctx.beginPath();
    ctx.arc(cx, this.y + 11, 8, 0, Math.PI * 2);
    ctx.fill();

    // Hardhat
    ctx.fillStyle = '#e6a825';
    ctx.beginPath();
    ctx.arc(cx, this.y + 9, 9.5, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(cx + (this.facing > 0 ? -7 : -12), this.y + 8, 19, 3);
    ctx.restore();
  }
}
