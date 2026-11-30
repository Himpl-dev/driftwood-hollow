import { drawChar, drawPortrait, mk, Look } from '../render/art';

export const SKIN = ['#fbe3cc', '#f0c8a0', '#e8b890', '#d49a6a', '#b07850', '#8a5a3a', '#6a4028', '#4a2c1a'];
export const HAIR = ['#1a1210', '#3a2418', '#5a3a20', '#8a5a30', '#c04a2a', '#e0a030', '#f0d070', '#e8e0d0', '#8a8a90', '#6a3a8a', '#3a6aaa', '#e86a9a', '#3a8a5a'];
export const CLOTH = ['#3a7ab8', '#5aa070', '#e0a040', '#c04a5a', '#8a5ac0', '#e86a9a', '#2a6a6a', '#c06a2a', '#e8e0c8', '#f4f4f0', '#3a3a3a', '#4a3a2a', '#3a4a6a', '#6a6a3a'];
export const STYLES: [string, string][] = [['short', 'Short'], ['long', 'Long'], ['bun', 'Bun'], ['pony', 'Ponytail'], ['curly', 'Curly'], ['braids', 'Braids'], ['spiky', 'Spiky'], ['mohawk', 'Mohawk'], ['bald', 'Bald']];
export const EYES = ['#3a2a1a', '#5a3a1a', '#2a4a7a', '#3a6a4a', '#5a6a7a', '#6a4a8a', '#8a6a2a'];
export const HATS: [string, string][] = [['', 'None'], ['cap', 'Cap'], ['straw', 'Straw hat'], ['beanie', 'Beanie'], ['bandana', 'Bandana'], ['flower', 'Flower'], ['top', 'Top hat']];

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export function randomLook(): Look {
  return {
    skin: pick(SKIN), hair: pick(HAIR), style: pick(STYLES)[0], eyes: pick(EYES), shirt: pick(CLOTH), pants: pick(CLOTH.slice(9)),
    hat: Math.random() < 0.4 ? pick(HATS.slice(1))[0] : undefined, dress: Math.random() < 0.3, glasses: Math.random() < 0.2,
  };
}

function el(tag: string, cls = '', html = '') { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }

/**
 * Mounts an interactive character creator into `root`. Returns a getter for the current look.
 * The preview animates (walks and turns) until the element is removed from the page.
 */
export function mountCreator(root: HTMLElement, initial: Look, onChange?: (l: Look) => void) {
  const look: Look = { ...initial };
  root.innerHTML = '';
  root.className = 'creator';

  // ---------- Preview ----------
  const left = el('div', 'cr-left');
  const prev = document.createElement('canvas'); prev.width = 144; prev.height = 176; prev.className = 'cr-preview';
  const face = document.createElement('canvas'); face.width = 96; face.height = 96; face.className = 'cr-face';
  const turn = el('div', 'cr-turn');
  const rot = (d: number) => { dirIdx = (dirIdx + d + 4) % 4; };
  const bL = el('button', 'btn', '⟲') as HTMLButtonElement; bL.title = 'Turn'; bL.onclick = () => rot(-1);
  const bR = el('button', 'btn', '⟳') as HTMLButtonElement; bR.title = 'Turn'; bR.onclick = () => rot(1);
  const walk = el('button', 'btn', '🚶 Walk') as HTMLButtonElement; walk.onclick = () => { walking = !walking; walk.textContent = walking ? '🧍 Stand' : '🚶 Walk'; };
  turn.append(bL, walk, bR);
  const rnd = el('button', 'btn', '🎲 Randomise') as HTMLButtonElement;
  rnd.style.textAlign = 'center';
  rnd.onclick = () => { Object.assign(look, { hat: undefined, beard: undefined, glasses: false, dress: false }, randomLook()); render(); };
  left.append(face, prev, turn, rnd);
  const fc = face.getContext('2d')!; fc.imageSmoothingEnabled = false;
  const fsmall = mk(32, 32); const fsc = fsmall.getContext('2d')!;
  const drawFace = () => { fsc.clearRect(0, 0, 32, 32); drawPortrait(fsc, look); fc.fillStyle = '#f0d8a8'; fc.fillRect(0, 0, 96, 96); fc.drawImage(fsmall, 0, 0, 96, 96); };

  // ---------- Options ----------
  const right = el('div', 'cr-right');
  root.append(left, right);

  let dirIdx = 0, walking = true, t = 0, last = performance.now();
  const DIRS = [0, 2, 3, 1];
  const small = mk(24, 30); const sc = small.getContext('2d')!;
  const pc = prev.getContext('2d')!; pc.imageSmoothingEnabled = false;
  const tick = (now: number) => {
    if (!prev.isConnected) return;
    const dt = (now - last) / 1000; last = now; t += dt;
    if (walking && Math.floor(t / 1.6) !== Math.floor((t - dt) / 1.6)) dirIdx = (dirIdx + 1) % 4;
    sc.clearRect(0, 0, 24, 30);
    drawChar(sc, look, 12, 28, DIRS[dirIdx], walking ? Math.floor(t * 7) % 4 : 0);
    pc.clearRect(0, 0, prev.width, prev.height);
    const g = pc.createLinearGradient(0, 0, 0, prev.height); g.addColorStop(0, '#bfe4f4'); g.addColorStop(0.75, '#e9f6fb'); g.addColorStop(0.75, '#7ccc5e'); g.addColorStop(1, '#5daa42');
    pc.fillStyle = g; pc.fillRect(0, 0, prev.width, prev.height);
    pc.drawImage(small, 0, 0, 24, 30, 0, -4, 144, 180);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  const changed = () => { drawFace(); onChange?.({ ...look }); };

  function swatches(label: string, colors: string[], get: () => string, set: (c: string) => void) {
    const row = el('div', 'cr-row');
    row.appendChild(el('div', 'cr-label', label));
    const wrap = el('div', 'cr-sw');
    for (const c of colors) {
      const s = el('button', 'swatch' + (get().toLowerCase() === c.toLowerCase() ? ' on' : '')) as HTMLButtonElement;
      s.style.background = c; s.title = c;
      s.onclick = () => { set(c); render(); };
      wrap.appendChild(s);
    }
    const custom = document.createElement('input'); custom.type = 'color'; custom.value = get(); custom.title = 'Pick any colour';
    custom.className = 'cr-custom';
    custom.oninput = () => { set(custom.value); changed(); for (const b of wrap.querySelectorAll('.swatch')) b.classList.remove('on'); };
    wrap.appendChild(custom);
    row.appendChild(wrap);
    return row;
  }
  function chooser(label: string, opts: [string, string][], get: () => string, set: (v: string) => void) {
    const row = el('div', 'cr-row');
    row.appendChild(el('div', 'cr-label', label));
    const wrap = el('div', 'cr-sw');
    const i = Math.max(0, opts.findIndex(([v]) => v === get()));
    const prevB = el('button', 'btn', '◀') as HTMLButtonElement; prevB.onclick = () => { set(opts[(i + opts.length - 1) % opts.length][0]); render(); };
    const nextB = el('button', 'btn', '▶') as HTMLButtonElement; nextB.onclick = () => { set(opts[(i + 1) % opts.length][0]); render(); };
    const name = el('span', 'cr-name', opts[i][1]);
    wrap.append(prevB, name, nextB);
    row.appendChild(wrap);
    return row;
  }
  function toggle(label: string, opts: [string, boolean][], get: () => boolean, set: (v: boolean) => void) {
    const row = el('div', 'cr-row');
    row.appendChild(el('div', 'cr-label', label));
    const wrap = el('div', 'cr-sw');
    for (const [nm, v] of opts) { const b = el('button', 'btn' + (get() === v ? ' active' : ''), nm) as HTMLButtonElement; b.onclick = () => { set(v); render(); }; wrap.appendChild(b); }
    row.appendChild(wrap);
    return row;
  }

  function render() {
    right.innerHTML = '';
    right.append(
      swatches('Skin', SKIN, () => look.skin, (c) => (look.skin = c)),
      swatches('Eyes', EYES, () => look.eyes || EYES[0], (c) => (look.eyes = c)),
      chooser('Hairstyle', STYLES, () => look.style, (v) => (look.style = v)),
      swatches('Hair colour', HAIR, () => look.hair, (c) => { look.hair = c; if (look.beard) look.beard = c; }),
      swatches('Top', CLOTH, () => look.shirt, (c) => (look.shirt = c)),
      toggle('Outfit', [['Trousers', false], ['Dress', true]], () => !!look.dress, (v) => (look.dress = v)),
      swatches(look.dress ? 'Leggings' : 'Trousers', CLOTH, () => look.pants, (c) => (look.pants = c)),
      chooser('Hat', HATS, () => look.hat || '', (v) => (look.hat = v || undefined)),
      toggle('Glasses', [['No', false], ['Yes', true]], () => !!look.glasses, (v) => (look.glasses = v)),
      toggle('Beard', [['No', false], ['Yes', true]], () => !!look.beard, (v) => (look.beard = v ? look.hair : undefined)),
    );
    changed();
  }
  render();
  return { get: (): Look => ({ ...look }) };
}
