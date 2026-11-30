import type { Game } from './game';
import { ITEMS, CROPS, FISH, SEASONS } from '../data/items';
import { NPCS, NPC_BY_ID } from '../data/npcs';

// ======================= KEY & BUTTON BINDINGS =======================
export const ACTIONS: { id: string; label: string; key: string; pad?: number }[] = [
  { id: 'up', label: 'Move up', key: 'w' }, { id: 'left', label: 'Move left', key: 'a' }, { id: 'down', label: 'Move down', key: 's' }, { id: 'right', label: 'Move right', key: 'd' },
  { id: 'use', label: 'Use tool / item', key: ' ', pad: 2 }, { id: 'interact', label: 'Interact / confirm', key: 'e', pad: 0 },
  { id: 'gift', label: 'Give gift', key: 'g' }, { id: 'eat', label: 'Eat', key: 'f' },
  { id: 'bag', label: 'Backpack', key: 'i', pad: 3 }, { id: 'map', label: 'Town map', key: 'm' }, { id: 'calendar', label: 'Calendar', key: 'c' },
  { id: 'craft', label: 'Crafting', key: 'k' }, { id: 'journal', label: 'Journal', key: 'j', pad: 8 }, { id: 'friends', label: 'Relationships', key: 'r' },
  { id: 'help', label: 'Help', key: 'h' }, { id: 'menu', label: 'Menu / back', key: 'escape', pad: 1 },
];
export const keyLabel = (k: string) => (k === ' ' ? 'Space' : k === 'escape' ? 'Esc' : k.length === 1 ? k.toUpperCase() : k);
const PAD_NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Select', 'Start'];
export const padLabel = (i: number) => PAD_NAMES[i] || `Button ${i}`;

/** Applies the player's custom bindings to the input system. The game itself always listens for the default keys. */
export function applyBindings(g: Game) {
  const keys = g.settings.keys || {}, pad = g.settings.pad || {};
  const remap = new Map<string, string>();
  const used = new Set<string>();
  for (const a of ACTIONS) { const phys = keys[a.id] || a.key; remap.set(phys, a.key); used.add(phys); }
  for (const a of ACTIONS) if (!used.has(a.key)) remap.set(a.key, ''); // a default key moved elsewhere does nothing now
  g.input.remap = remap;
  const padMap: [number, string][] = [[9, 'escape'], [12, 'w'], [13, 's'], [14, 'a'], [15, 'd']];
  for (const a of ACTIONS) if (a.pad !== undefined) padMap.push([pad[a.id] ?? a.pad, a.key]);
  g.input.padMap = padMap;
}

// ======================= COLOUR VISION & TEXT SIZE =======================
// Daltonisation-style colour shift matrices: they push confusable colours apart for each type of colour blindness.
const CB: Record<string, string> = {
  deuteranopia: '0.8 0.2 0 0 0  0.258 0.742 0 0 0  0 0.142 0.858 0 0  0 0 0 1 0',
  protanopia: '0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0',
  tritanopia: '0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0',
};
const ASSIST: Record<string, string> = {
  // corrections (rather than simulations): exaggerate the channels that remain distinguishable
  deuteranopia: '1 0.35 -0.35 0 0  -0.15 1.15 0 0 0  0 0.4 0.8 0 0  0 0 0 1 0',
  protanopia: '0.75 0.5 -0.25 0 0  0 1 0 0 0  -0.2 0.4 1 0 0  0 0 0 1 0',
  tritanopia: '1 0 0 0 0  0 0.8 0.3 0 0  0 -0.3 1.2 0 0  0 0 0 1 0',
};
export function applyVision(g: Game) {
  let svg = document.getElementById('cb-filters');
  if (!svg) {
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg') as any;
    svg!.id = 'cb-filters'; svg!.setAttribute('style', 'position:absolute;width:0;height:0');
    svg!.innerHTML = Object.entries(ASSIST).map(([k, v]) => `<filter id="cb-${k}"><feColorMatrix type="matrix" values="${v}"/></filter>`).join('');
    document.body.appendChild(svg!);
  }
  const mode = g.settings.vision || 'none';
  const f = mode === 'none' ? '' : mode === 'contrast' ? 'contrast(1.25) saturate(1.3)' : `url(#cb-${mode})`;
  (document.getElementById('game') as HTMLElement).style.filter = f;
  (document.getElementById('ui') as HTMLElement).style.filter = mode === 'contrast' ? f : '';
  (document.getElementById('ui') as HTMLElement).style.zoom = String(g.settings.textScale || 1);
}
export const VISION_MODES: [string, string][] = [['none', 'Normal'], ['deuteranopia', 'Deuteranopia assist (red-green)'], ['protanopia', 'Protanopia assist (red-green)'], ['tritanopia', 'Tritanopia assist (blue-yellow)'], ['contrast', 'High contrast']];
void CB; void SEASONS;

// ======================= MODS =======================
/**
 * A mod is a JSON file. Everything is optional:
 * { "name": "My Mod",
 *   "items":  [{ "id": "kiwi", "name": "Kiwi", "cat": "crop", "sell": 90, "icon": "round", "c": "#7a9a3a", "c2": "#4a6a2a" }],
 *   "crops":  [{ "id": "kiwi", "name": "Kiwi", "seasons": [1], "best": 1, "days": 6, "seedPrice": 60, "sell": 90, "icon": "round", "c": "#7a9a3a", "c2": "#4a6a2a" }],
 *   "fish":   [{ "id": "pike", "name": "Pike", "sell": 120, "where": ["river"], "seasons": [0,1,2,3], "from": 360, "to": 1560, "diff": 50, "c": "#5a7a5a", "c2": "#3a4a3a" }],
 *   "villagers": [{ "id": "nell", "name": "Nell", "title": "Beekeeper", "look": {...}, "schedule": [{ "t": 360, "at": "town:square_w" }],
 *                   "loves": [], "likes": [], "hates": [], "intro": "...", "lines": [["..."],[],[],[]], "react": {"love":"","like":"","meh":"","hate":""} }],
 *   "dialogue": { "pippa": ["An extra line Pippa can say."] } }
 */
const MOD_KEY = 'driftwood_hollow_mods';
export function installedMods(): any[] { try { return JSON.parse(localStorage.getItem(MOD_KEY) || '[]'); } catch { return []; } }
export function saveMods(mods: any[]) { try { localStorage.setItem(MOD_KEY, JSON.stringify(mods)); return true; } catch { return false; } }
export function applyMods(): string[] {
  const log: string[] = [];
  for (const mod of installedMods()) {
    try {
      for (const it of mod.items || []) ITEMS[it.id] = { buy: 0, sell: 0, icon: 'round', c: '#aaa', cat: 'special', ...it };
      for (const c of mod.crops || []) {
        CROPS[c.id] = { id: c.id, seed: c.id + '_seed', name: c.name, seasons: c.seasons, best: c.best ?? c.seasons[0], days: c.days, regrow: c.regrow, color: c.c, color2: c.c2 };
        ITEMS[c.id + '_seed'] = { id: c.id + '_seed', name: c.name + ' Seeds', cat: 'seed', buy: c.seedPrice, sell: Math.floor(c.seedPrice / 2), icon: 'seed', c: c.c, c2: c.c2, crop: c.id, desc: `${c.name} (from the mod "${mod.name}"). Thrives in ${SEASONS[c.best ?? c.seasons[0]]}.` };
        if (!ITEMS[c.id]) ITEMS[c.id] = { id: c.id, name: c.name, cat: 'crop', buy: 0, sell: c.sell, icon: c.icon || 'round', c: c.c, c2: c.c2, energy: Math.round(c.sell / 4) };
      }
      for (const f of mod.fish || []) {
        ITEMS[f.id] = { id: f.id, name: f.name, cat: 'fish', buy: 0, sell: f.sell, icon: 'fish', c: f.c, c2: f.c2 };
        FISH.push({ id: f.id, where: f.where, seasons: f.seasons, from: f.from ?? 360, to: f.to ?? 1560, diff: f.diff ?? 40, weight: f.weight ?? 8 });
      }
      for (const v of mod.villagers || []) if (!NPC_BY_ID[v.id]) { NPCS.push(v); NPC_BY_ID[v.id] = v; }
      for (const [id, lines] of Object.entries(mod.dialogue || {})) NPC_BY_ID[id]?.lines[0].push(...(lines as string[]));
      log.push(`Loaded mod: ${mod.name || 'Untitled'}`);
    } catch (e) { log.push(`Mod "${mod?.name}" failed to load: ${(e as Error).message}`); }
  }
  return log;
}

// ======================= TOUCH CONTROLS =======================
export function setupTouch(g: Game) {
  const coarse = window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window;
  if (!coarse) return;
  const root = document.createElement('div'); root.id = 'touch';
  root.innerHTML = `<div class="joy"><div class="knob"></div></div>
    <div class="tbtns"><button data-k=" ">Use</button><button data-k="e">Talk</button><button data-k="i">Bag</button><button data-k="m">Map</button><button data-k="escape">Menu</button></div>`;
  document.body.appendChild(root);
  const joy = root.querySelector('.joy') as HTMLElement, knob = root.querySelector('.knob') as HTMLElement;
  let jid: number | null = null, cx = 0, cy = 0;
  const setDirs = (dx: number, dy: number) => {
    const t = g.input.touchDown; t.clear();
    const d = Math.hypot(dx, dy); if (d < 12) return;
    if (dx / d < -0.4) t.add('a'); if (dx / d > 0.4) t.add('d'); if (dy / d < -0.4) t.add('w'); if (dy / d > 0.4) t.add('s');
  };
  joy.addEventListener('touchstart', (e) => { const tt = e.changedTouches[0]; jid = tt.identifier; const r = joy.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; e.preventDefault(); }, { passive: false });
  joy.addEventListener('touchmove', (e) => {
    for (const tt of Array.from(e.changedTouches)) if (tt.identifier === jid) {
      const dx = Math.max(-40, Math.min(40, tt.clientX - cx)), dy = Math.max(-40, Math.min(40, tt.clientY - cy));
      knob.style.transform = `translate(${dx}px, ${dy}px)`; setDirs(dx, dy);
    }
    e.preventDefault();
  }, { passive: false });
  const end = () => { jid = null; knob.style.transform = ''; g.input.touchDown.clear(); };
  joy.addEventListener('touchend', end); joy.addEventListener('touchcancel', end);
  for (const b of Array.from(root.querySelectorAll('button'))) {
    const k = (b as HTMLElement).dataset.k!;
    b.addEventListener('touchstart', (e) => { g.input.pressed.add(k); g.input.touchDown.add(k); e.preventDefault(); }, { passive: false });
    b.addEventListener('touchend', () => g.input.touchDown.delete(k));
  }
}
