export class Input {
  down = new Set<string>();
  pressed = new Set<string>();
  mouse = { x: 0, y: 0, left: false, right: false, leftPressed: false, rightPressed: false, wheel: 0, moved: false };

  constructor(canvas: HTMLCanvasElement) {
    window.addEventListener('gamepadconnected', () => this.pollGamepad());
    window.addEventListener('keydown', (e) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      const raw = e.key.toLowerCase();
      if (this.capture) { e.preventDefault(); const cb = this.capture; this.capture = null; cb(raw); return; }
      const k = this.translate(raw);
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(raw)) e.preventDefault();
      if (!k) return;
      if (!this.down.has(k)) this.pressed.add(k);
      this.down.add(k);
    });
    window.addEventListener('keyup', (e) => { const k = this.translate(e.key.toLowerCase()); if (k) this.down.delete(k); });
    window.addEventListener('blur', () => this.down.clear());
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - r.left; this.mouse.y = e.clientY - r.top; this.mouse.moved = true;
    });
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) { this.mouse.left = true; this.mouse.leftPressed = true; }
      if (e.button === 2) { this.mouse.right = true; this.mouse.rightPressed = true; }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouse.left = false;
      if (e.button === 2) this.mouse.right = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => { this.mouse.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
  }
  // ---------- Gamepad ----------
  // A = interact/confirm (e), X = use tool (space), B = back/menu (escape), Y = backpack (i),
  // LB/RB = hotbar, Back/Select = journal, Start = menu, D-pad/left stick = move.
  padDown = new Set<string>();
  /** Held keys from the on-screen touch controls. */
  touchDown = new Set<string>();
  /** Physical key -> the default key the game listens for ('' = disabled). Set from settings. */
  remap = new Map<string, string>();
  /** Gamepad button index -> game key. */
  padMap: [number, string][] = [[0, 'e'], [1, 'escape'], [2, ' '], [3, 'i'], [8, 'j'], [9, 'escape'], [12, 'w'], [13, 's'], [14, 'a'], [15, 'd']];
  /** When set, the next key press is handed to this callback instead of the game (for rebinding). */
  capture: ((k: string) => void) | null = null;
  padCapture: ((b: number) => void) | null = null;
  translate(k: string) { return this.remap.has(k) ? this.remap.get(k)! : k; }
  private padPrev: boolean[] = [];
  private stickPrev = { x: 0, y: 0 };
  padConnected = false;
  onPadConnect: ((name: string) => void) | null = null;

  pollGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = Array.from(pads).find((p) => p && p.connected);
    if (!gp) { if (this.padConnected) { this.padConnected = false; this.padDown.clear(); } return; }
    if (!this.padConnected) { this.padConnected = true; this.onPadConnect?.(gp.id); }
    if (this.padCapture) {
      const b = gp.buttons.findIndex((x, i) => x.pressed && !this.padPrev[i]);
      this.padPrev = gp.buttons.map((x) => x.pressed);
      if (b >= 0) { const cb = this.padCapture; this.padCapture = null; cb(b); }
      return;
    }
    const map = this.padMap;
    const held = new Set<string>();
    for (const [i, k] of map) {
      const p = !!gp.buttons[i]?.pressed;
      if (p) held.add(k);
      if (p && !this.padPrev[i]) this.pressed.add(k);
    }
    for (const [i, dir] of [[4, -1], [5, 1]] as [number, number][]) { const p = !!gp.buttons[i]?.pressed; if (p && !this.padPrev[i]) this.mouse.wheel += dir; }
    this.padPrev = gp.buttons.map((b) => b.pressed);
    const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, dz = 0.4;
    const sx = ax < -dz ? -1 : ax > dz ? 1 : 0, sy = ay < -dz ? -1 : ay > dz ? 1 : 0;
    if (sx < 0) held.add('a'); if (sx > 0) held.add('d'); if (sy < 0) held.add('w'); if (sy > 0) held.add('s');
    if (sx !== this.stickPrev.x && sx) this.pressed.add(sx < 0 ? 'a' : 'd');
    if (sy !== this.stickPrev.y && sy) this.pressed.add(sy < 0 ? 'w' : 's');
    this.stickPrev = { x: sx, y: sy };
    this.padDown = held;
  }

  isDown(...keys: string[]) { return keys.some((k) => this.down.has(k) || this.padDown.has(k) || this.touchDown.has(k)); }
  wasPressed(...keys: string[]) { return keys.some((k) => this.pressed.has(k)); }
  endFrame() {
    this.pressed.clear();
    this.mouse.leftPressed = false; this.mouse.rightPressed = false; this.mouse.wheel = 0;
  }
}
