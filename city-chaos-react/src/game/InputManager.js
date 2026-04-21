export class InputManager {
  constructor(domElement) {
    this._k     = {};   // held keys (by code)
    this._just  = {};   // pressed this frame
    this.locked = false;
    this._domEl = domElement;

    /** Set this to receive mouse deltas each mouse-move event */
    this.onMouseMove = null;

    this._onKeyDown = (e) => {
      if (!this._k[e.code]) this._just[e.code] = true;
      this._k[e.code] = true;
      if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))
        e.preventDefault();
    };
    this._onKeyUp   = (e) => { this._k[e.code] = false; };
    this._onMouseMove = (e) => {
      if (this.locked && this.onMouseMove) {
        this.onMouseMove(e.movementX, e.movementY);
      }
    };
    this._onPointerLock = () => {
      this.locked = document.pointerLockElement === domElement ||
                    document.pointerLockElement === domElement.querySelector('canvas');
    };

    window.addEventListener('keydown',        this._onKeyDown);
    window.addEventListener('keyup',          this._onKeyUp);
    document.addEventListener('mousemove',    this._onMouseMove);
    document.addEventListener('pointerlockchange', this._onPointerLock);
  }

  /* ── Direction properties ─────────────────────────── */
  get up()    { return !!(this._k['KeyW'] || this._k['ArrowUp']); }
  get down()  { return !!(this._k['KeyS'] || this._k['ArrowDown']); }
  get left()  { return !!(this._k['KeyA'] || this._k['ArrowLeft']); }
  get right() { return !!(this._k['KeyD'] || this._k['ArrowRight']); }
  get shift() { return !!(this._k['ShiftLeft'] || this._k['ShiftRight']); }

  /** Returns true once per press (resets at end of frame via flush()) */
  justPressed(key) {
    // Accept single char ('f', 'h') or full code ('KeyF')
    const code = key.length === 1
      ? `Key${key.toUpperCase()}`
      : key;
    return !!this._just[code];
  }

  /** Call at the end of each game-loop tick to clear just-pressed state */
  flush() {
    this._just = {};
  }

  /** raw code query */
  down(code) { return !!this._k[code]; }

  dispose() {
    window.removeEventListener('keydown',          this._onKeyDown);
    window.removeEventListener('keyup',            this._onKeyUp);
    document.removeEventListener('mousemove',      this._onMouseMove);
    document.removeEventListener('pointerlockchange', this._onPointerLock);
  }
}
