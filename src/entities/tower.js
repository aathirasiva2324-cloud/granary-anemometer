import { AnemometerRotor } from './rotor.js';

/**
 * Non-connected silo-chute anemometer tower with a mounted cup rotor,
 * control junction box, and proximity-based player interaction.
 */
export class AnemometerTower {
  /**
   * @param {object} config
   * @param {string} config.id
   * @param {string} config.label
   * @param {number} config.x Center X of tower mast
   * @param {number} config.baseY Y coordinate of tower base (resting on floor/platform)
   * @param {number} [config.height=130] Mast height in pixels
   * @param {number} [config.initialStep=0] Initial rotor step (0..7)
   * @param {number} [config.baseWind=40] Base chute draft value
   * @param {number} [config.targetWind=60] Target wind-speed gauge value
   * @param {number} [config.chuteAngleDeg=0] Optimal chute wind intake angle in degrees
   * @param {number} [config.gain=30] Wind sensitivity to rotor alignment
   */
  constructor({
    id,
    label,
    x,
    baseY,
    height = 130,
    initialStep = 0,
    baseWind = 40,
    targetWind = 60,
    chuteAngleDeg = 0,
    gain = 30,
  }) {
    this.id = id;
    this.label = label;
    this.x = x;
    this.baseY = baseY;
    this.height = height;
    this.rotorX = x;
    this.rotorY = baseY - height;
    this.rotor = new AnemometerRotor(initialStep, 30);

    this.baseWind = baseWind;
    this.targetWind = targetWind;
    this.chuteAngleDeg = chuteAngleDeg;
    this.gain = gain;
    this.currentWind = baseWind;
    this.displayWind = baseWind;

    this.isInRange = false;
    this.isSelected = false;
    this.isMatched = false;
    this.refundClaimed = false;
    this.interactionRadius = 64;
    this.interactFlash = 0;
    this.wheelAngle = 0;
  }

  /** Trigger mechanical feedback pulse when player adjusts rotor angle. */
  triggerInteractFeedback(delta) {
    this.interactFlash = 0.25;
    this.wheelAngle += delta * (Math.PI / 2);
  }

  /**
   * Check whether the player is close enough to the tower's control box or mast to interact.
   * @param {{x:number, y:number, width:number, height:number}} player
   * @returns {boolean}
   */
  isPlayerInRange(player) {
    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;
    const dx = Math.abs(px - this.x);
    const withinVertical = py >= this.rotorY - 30 && py <= this.baseY + 24;
    return dx <= this.interactionRadius && withinVertical;
  }

  /**
   * Distance from player center to tower center for picking the closest tower.
   * @param {{x:number, y:number, width:number, height:number}} player
   */
  distanceToPlayer(player) {
    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;
    return Math.hypot(px - this.x, py - (this.baseY - 40));
  }

  /** @param {number} dt */
  update(dt) {
    this.rotor.update(dt, this.currentWind);
    const windDiff = this.currentWind - this.displayWind;
    if (Math.abs(windDiff) < 0.05) {
      this.displayWind = this.currentWind;
    } else {
      this.displayWind += windDiff * Math.min(1, 10 * dt);
    }
    if (this.interactFlash > 0) {
      this.interactFlash = Math.max(0, this.interactFlash - dt);
    }
  }

  /**
   * Render tower mast, control box, rotor, and selection indicator.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    ctx.save();

    // Base mounting plate
    ctx.fillStyle = '#2c3744';
    ctx.fillRect(this.x - 18, this.baseY - 10, 36, 10);

    // Lattice steel mast
    ctx.strokeStyle = this.isSelected ? '#d8a648' : '#55677b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(this.x - 8, this.baseY - 10);
    ctx.lineTo(this.x - 4, this.rotorY + 8);
    ctx.moveTo(this.x + 8, this.baseY - 10);
    ctx.lineTo(this.x + 4, this.rotorY + 8);
    ctx.stroke();

    // Cross-bracing rungs
    ctx.lineWidth = 1.5;
    const steps = Math.max(3, Math.floor(this.height / 26));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const y = this.baseY - 10 - t * (this.height - 18);
      const halfW = 8 - t * 4;
      ctx.beginPath();
      ctx.moveTo(this.x - halfW, y);
      ctx.lineTo(this.x + halfW, y);
      ctx.stroke();
    }

    // Control junction box near base
    const boxY = this.baseY - 54;
    ctx.fillStyle = '#1d252f';
    ctx.fillRect(this.x - 15, boxY, 30, 28);
    ctx.strokeStyle = this.isSelected
      ? '#ffd166'
      : this.isMatched
        ? '#4cd97b'
        : '#607388';
    ctx.lineWidth = this.isSelected ? 2.5 : 1.5;
    ctx.strokeRect(this.x - 15, boxY, 30, 28);

    // Status LED
    ctx.fillStyle = this.isMatched
      ? '#4cd97b'
      : this.isSelected
        ? '#ffd166'
        : '#8b9bb0';
    ctx.beginPath();
    ctx.arc(this.x, boxY + 9, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Tower ID label
    ctx.fillStyle = '#eef3f8';
    ctx.font = '700 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.label, this.x, boxY + 23);

    // Mechanical adjustment handwheel on side of junction box
    ctx.save();
    ctx.translate(this.x + 20, boxY + 14);
    ctx.rotate(this.wheelAngle);
    ctx.strokeStyle = this.interactFlash > 0 ? '#ffd166' : '#7b8fa6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.moveTo(0, -6);
    ctx.lineTo(0, 6);
    ctx.stroke();
    ctx.restore();

    // Mounted AnemometerRotor
    this.rotor.render(ctx, this.rotorX, this.rotorY, {
      isSelected: this.isSelected,
      isMatched: this.isMatched,
      chuteAngleDeg: this.chuteAngleDeg,
    });

    // Angle readout & interaction prompt when selected
    if (this.isSelected) {
      ctx.fillStyle = 'rgba(13, 18, 25, 0.92)';
      ctx.fillRect(this.x - 58, this.rotorY - 72, 116, 24);
      ctx.strokeStyle = this.isMatched ? '#4cd97b' : '#d8a648';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(this.x - 58, this.rotorY - 72, 116, 24);

      ctx.fillStyle = this.isMatched ? '#4cd97b' : '#ffd166';
      ctx.font = '700 12px "Segoe UI", sans-serif';
      const statusText = this.isMatched
        ? `${this.rotor.getAngleDegrees()}° MATCH`
        : `[Q/E] ${this.rotor.getAngleDegrees()}°`;
      ctx.fillText(statusText, this.x, this.rotorY - 56);
    }

    ctx.restore();
  }
}
