/**
 * Industrial 3-cup anemometer rotor with discrete 45-degree angle steps,
 * shortest-arc smooth rotation interpolation, and calibration dial geometry.
 */
export const ROTOR_STEPS = 8; // 8 discrete 45-degree positions (0..315 deg)
export const STEP_ANGLE_DEG = 360 / ROTOR_STEPS;
export const STEP_ANGLE_RAD = (Math.PI * 2) / ROTOR_STEPS;

/**
 * Normalize an angle in radians to [-PI, PI].
 * @param {number} angle
 * @returns {number}
 */
export function normalizeAngle(angle) {
  let a = (angle + Math.PI) % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a - Math.PI;
}

export class AnemometerRotor {
  /**
   * @param {number} initialStep Integer step 0..7
   * @param {number} radius Arm length in pixels
   */
  constructor(initialStep = 0, radius = 34) {
    this.radius = radius;
    this.stepIndex = ((initialStep % ROTOR_STEPS) + ROTOR_STEPS) % ROTOR_STEPS;
    this.targetAngle = this.stepIndex * STEP_ANGLE_RAD;
    this.visualAngle = this.targetAngle;
    this.spinPhase = 0;
    this.angularSpeed = 16; // rad/s crisp detent smoothing rate
  }

  /** @returns {number} Current discrete angle in degrees (0, 45, ..., 315). */
  getAngleDegrees() {
    return this.stepIndex * STEP_ANGLE_DEG;
  }

  /**
   * Set exact discrete step index (0..7).
   * @param {number} step
   */
  setStep(step) {
    this.stepIndex = ((Math.round(step) % ROTOR_STEPS) + ROTOR_STEPS) % ROTOR_STEPS;
    this.targetAngle = this.stepIndex * STEP_ANGLE_RAD;
  }

  /**
   * Rotate rotor by a discrete step delta (+1 = clockwise, -1 = counter-clockwise).
   * @param {number} delta
   * @returns {number} New step index
   */
  rotateStep(delta) {
    this.setStep(this.stepIndex + delta);
    return this.stepIndex;
  }

  /**
   * Smoothly interpolate visualAngle toward targetAngle along the shortest arc.
   * @param {number} dt
   * @param {number} windSpeed Optional wind speed for subtle cup vibration/spin indicator
   */
  update(dt, windSpeed = 0) {
    const diff = normalizeAngle(this.targetAngle - this.visualAngle);
    if (Math.abs(diff) < 0.002) {
      this.visualAngle = this.targetAngle;
    } else {
      const step = diff * Math.min(1, this.angularSpeed * dt);
      this.visualAngle += step;
    }

    // Subtle secondary cup-flutter phase driven by wind speed
    this.spinPhase += windSpeed * 0.25 * dt;
  }

  /**
   * Render the calibration ring, chute intake marker, 3-cup rotor arms, directional vane, and center hub.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} cx
   * @param {number} cy
   * @param {{ isSelected?: boolean, isMatched?: boolean, chuteAngleDeg?: number }} [options]
   */
  render(ctx, cx, cy, options = {}) {
    const { isSelected = false, isMatched = false, chuteAngleDeg = null } = options;

    ctx.save();
    ctx.translate(cx, cy);

    // Outer calibration dial ring with 8 step ticks
    ctx.strokeStyle = isSelected
      ? 'rgba(216, 166, 72, 0.9)'
      : isMatched
        ? 'rgba(76, 217, 123, 0.65)'
        : 'rgba(139, 155, 176, 0.35)';
    ctx.lineWidth = isSelected ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + 9, 0, Math.PI * 2);
    ctx.stroke();

    // Silo-chute airflow intake chevron on calibration ring
    if (chuteAngleDeg !== null) {
      const intakeRad = (chuteAngleDeg * Math.PI) / 180 - Math.PI / 2;
      ctx.save();
      ctx.rotate(intakeRad);
      ctx.fillStyle = isMatched ? '#4cd97b' : 'rgba(108, 196, 238, 0.85)';
      ctx.beginPath();
      ctx.moveTo(this.radius + 17, 0);
      ctx.lineTo(this.radius + 11, -4);
      ctx.lineTo(this.radius + 11, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    for (let i = 0; i < ROTOR_STEPS; i++) {
      const a = i * STEP_ANGLE_RAD - Math.PI / 2;
      const inner = this.radius + 5;
      const outer = this.radius + 11;
      ctx.strokeStyle =
        i === this.stepIndex
          ? '#ffd166'
          : 'rgba(154, 168, 184, 0.45)';
      ctx.lineWidth = i === this.stepIndex ? 2.5 : 1.2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
      ctx.stroke();
    }

    // Rotate assembly (0 deg points straight up)
    ctx.rotate(this.visualAngle - Math.PI / 2);

    // Primary alignment vane pointer
    ctx.fillStyle = isMatched ? '#4cd97b' : '#d8a648';
    ctx.beginPath();
    ctx.moveTo(this.radius + 4, 0);
    ctx.lineTo(this.radius - 7, -5);
    ctx.lineTo(this.radius - 7, 5);
    ctx.closePath();
    ctx.fill();

    // 3 radial arms + hemispherical wind cups (120 deg apart)
    for (let i = 0; i < 3; i++) {
      const armAngle = (i * Math.PI * 2) / 3;
      ctx.save();
      ctx.rotate(armAngle);

      // Steel arm & mounting collar
      ctx.strokeStyle = '#9aa8b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(this.radius - 4, 0);
      ctx.stroke();

      ctx.fillStyle = '#4c5b6e';
      ctx.fillRect(10, -2.5, 5, 5);

      // Hemispherical anemometer cup at tip with concave interior shading
      const cupX = this.radius - 2;
      ctx.fillStyle = i === 0 ? '#e6a825' : '#5c6f85';
      ctx.beginPath();
      ctx.arc(cupX, 0, 8, -Math.PI / 2, Math.PI / 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(12, 18, 25, 0.35)';
      ctx.beginPath();
      ctx.arc(cupX + 1, 0, 4.5, -Math.PI / 2, Math.PI / 2);
      ctx.closePath();
      ctx.fill();

      // Cup rim highlight
      ctx.strokeStyle = '#eef3f8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cupX, -8);
      ctx.lineTo(cupX, 8);
      ctx.stroke();

      ctx.restore();
    }

    // Center riveted hub
    ctx.fillStyle = '#26303d';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8b9bb0';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = isSelected ? '#ffd166' : '#d8a648';
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
