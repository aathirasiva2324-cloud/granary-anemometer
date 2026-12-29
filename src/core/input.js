/**
 * Keyboard input manager supporting continuous held keys and single-frame edge presses.
 */
export class InputManager {
  constructor() {
    this.held = new Set();
    this.justPressed = new Set();

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onBlur = this._onBlur.bind(this);

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  /** @param {KeyboardEvent} e */
  _onKeyDown(e) {
    const preventCodes = [
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'Space',
    ];
    if (preventCodes.includes(e.code)) {
      e.preventDefault();
    }
    if (!this.held.has(e.code)) {
      this.justPressed.add(e.code);
    }
    this.held.add(e.code);
  }

  /** @param {KeyboardEvent} e */
  _onKeyUp(e) {
    this.held.delete(e.code);
  }

  _onBlur() {
    this.held.clear();
    this.justPressed.clear();
  }

  /** @param {string[]} codes */
  isAnyHeld(codes) {
    return codes.some((code) => this.held.has(code));
  }

  /** @param {string[]} codes */
  wasAnyJustPressed(codes) {
    return codes.some((code) => this.justPressed.has(code));
  }

  get moveLeft() {
    return this.isAnyHeld(['ArrowLeft', 'KeyA']);
  }

  get moveRight() {
    return this.isAnyHeld(['ArrowRight', 'KeyD']);
  }

  get jumpPressed() {
    return this.wasAnyJustPressed(['ArrowUp', 'KeyW', 'Space']);
  }

  get jumpHeld() {
    return this.isAnyHeld(['ArrowUp', 'KeyW', 'Space']);
  }

  get rotateCCWPressed() {
    return this.wasAnyJustPressed(['KeyQ', 'BracketLeft']);
  }

  get rotateCWPressed() {
    return this.wasAnyJustPressed(['KeyE', 'BracketRight']);
  }

  get interactPressed() {
    return this.wasAnyJustPressed(['KeyF', 'Enter']);
  }

  get pausePressed() {
    return this.wasAnyJustPressed(['KeyP', 'Escape']);
  }

  get restartPressed() {
    return this.wasAnyJustPressed(['KeyR']);
  }

  get confirmPressed() {
    return this.wasAnyJustPressed(['Enter', 'Space']);
  }

  get mutePressed() {
    return this.wasAnyJustPressed(['KeyM']);
  }

  get selectLevel1Pressed() {
    return this.wasAnyJustPressed(['Digit1']);
  }

  get selectLevel2Pressed() {
    return this.wasAnyJustPressed(['Digit2']);
  }

  /** Clear single-frame press states at the end of each update tick. */
  endFrame() {
    this.justPressed.clear();
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
  }
}
