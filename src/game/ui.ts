import type { Game } from './game';
import { ITEMS, SEASONS, itemName } from '../data/items';
import { SHOPS, ANIMALS, BUILDS, TOOL_UPGRADES, Entry } from '../data/shops';
import { NPCS, NPC_BY_ID, CREATURES, CREATURE_HINTS } from '../data/npcs';
import { itemIconURL, portraitURL } from '../render/art';
import { fmtTime, hearts, PLAYER_LOOKS, hasSave } from './state';
import { FESTIVALS, BIRTHDAYS, festivalOn } from '../data/calendar';
import { thrivingIn, CROPS } from '../data/items';
import * as SZ from './seasonal';
import { mountCreator, randomLook } from './creator';
import * as GD from './guide';
import { familyOf } from '../data/npcs';
import type { Look } from '../render/art';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEATHER_ICON: Record<string, string> = { sun: '☀️', rain: '🌧️', storm: '⛈️', snow: '❄️' };

function el(tag: string, cls = '', html = ''): HTMLElement { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
function esc(s: string) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

export interface Choice { label: string; fn?: () => void; disabled?: boolean; }
interface DialogOpts { portrait?: string; choices?: Choice[]; onClose?: () => void; hearts?: number; sub?: string; }

export class UI {
  root = document.getElementById('ui')!;
  hud = el('div', 'box'); bars = el('div'); hotbar = el('div', 'box'); toasts = el('div'); itemName = el('div');
  dialogEl = el('div', 'box hidden'); panelEl = el('div', 'box hidden'); fishEl = el('div', 'box hidden'); summaryEl = el('div', 'box hidden');
  oxyEl = el('div', 'box hidden'); fader = el('div'); hint = el('div'); timerEl = el('div', 'box hidden');
  calSeason = 0; panelFocus = -1;
  energyFill!: HTMLElement; hpFill!: HTMLElement; hpBar!: HTMLElement;
  fishCanvas!: HTMLCanvasElement; fishProg!: HTMLCanvasElement;
  pages: string[] = []; page = 0; shown = 0; dopts: DialogOpts = {}; speaker = '';
  panelKind = ''; pick = -1; shopId = ''; shopTab: 'buy' | 'sell' = 'buy'; nameTimer = 0;
  focusIdx = 0;

  constructor(public g: Game) {
    this.hud.id = 'hud'; this.bars.id = 'bars'; this.hotbar.id = 'hotbar'; this.toasts.id = 'toasts'; this.itemName.id = 'itemname';
    this.dialogEl.id = 'dialog'; this.panelEl.id = 'panel'; this.fishEl.id = 'fish'; this.summaryEl.id = 'summary'; this.oxyEl.id = 'oxygen';
    this.fader.id = 'fader'; this.hint.id = 'help-hint';
    this.hint.textContent = 'WASD move · Space/Click use · E/Right-click interact · G gift · I bag · M map · C calendar · K craft · J journal · R friends · H help · Esc menu';
    this.timerEl.id = 'timer'; this.root.appendChild(this.timerEl);
    this.bars.innerHTML = `<div class="box bar" id="hpbar"><span class="lbl">HP</span><div class="fill" style="background:#e05a5a"></div></div><div class="box bar"><span class="lbl">E</span><div class="fill" style="background:#5ac04a"></div></div>`;
    this.oxyEl.innerHTML = `<div class="fill"></div>`;
    for (const e of [this.hud, this.bars, this.hotbar, this.toasts, this.itemName, this.dialogEl, this.panelEl, this.fishEl, this.summaryEl, this.oxyEl, this.hint, this.fader]) this.root.appendChild(e);
    this.hpBar = this.bars.querySelector('#hpbar')!;
    this.hpFill = this.hpBar.querySelector('.fill')!;
    this.energyFill = this.bars.children[1].querySelector('.fill')!;
    this.fishEl.innerHTML = `<canvas width="60" height="300"></canvas><canvas width="14" height="300"></canvas>`;
    this.fishCanvas = this.fishEl.children[0] as HTMLCanvasElement; this.fishProg = this.fishEl.children[1] as HTMLCanvasElement;
    this.dialogEl.addEventListener('mousedown', (e) => { if ((e.target as HTMLElement).tagName !== 'BUTTON') this.advance(); });
    this.setPlayVisible(false);
  }

  setPlayVisible(v: boolean) { for (const e of [this.hud, this.bars, this.hotbar, this.hint]) e.classList.toggle('hidden', !v); }
  timer(text: string | null) { this.timerEl.classList.toggle('hidden', text === null); if (text !== null) this.timerEl.textContent = text; }

  isBlocking() { return !this.dialogEl.classList.contains('hidden') || !this.panelEl.classList.contains('hidden') || !this.summaryEl.classList.contains('hidden') || !this.fishEl.classList.contains('hidden'); }
  dialogOpen() { return !this.dialogEl.classList.contains('hidden'); }

  fade(on: boolean) { this.fader.style.opacity = on ? '1' : '0'; }

  // ---------- Toasts ----------
  toast(text: string, icon?: string) {
    const t = el('div', 'box toast');
    if (icon && ITEMS[icon]) { const img = document.createElement('img'); img.src = itemIconURL(icon); t.appendChild(img); }
    t.appendChild(document.createTextNode(text));
    this.toasts.appendChild(t);
    while (this.toasts.children.length > 5) this.toasts.firstChild!.remove();
    setTimeout(() => { t.style.transition = 'opacity .5s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 500); }, 3200);
  }

  // ---------- HUD ----------
  updateHUD() {
    const s = this.g.s;
    const dow = DAYS[(s.day - 1) % 7];
    this.hud.innerHTML = `<div class="row date"><span>${dow} ${s.day}</span><span>${SEASONS[s.season]}, Y${s.year}</span></div>
      <div class="row"><span class="time">${fmtTime(s.time)}</span><span style="font-size:22px">${WEATHER_ICON[s.weather]}</span></div>
      <div class="row"><span class="gold">${s.gold.toLocaleString()}g</span></div>
      <div class="loc">${esc(this.g.map?.name || '')}</div>${this.todayLine()}`;
    this.energyFill.style.height = `${Math.max(0, (s.energy / s.maxEnergy) * 100)}%`;
    this.energyFill.style.background = s.energy / s.maxEnergy > 0.5 ? '#5ac04a' : s.energy / s.maxEnergy > 0.2 ? '#e0c040' : '#e05a3a';
    this.hpFill.style.height = `${Math.max(0, (s.hp / s.maxHp) * 100)}%`;
    const showHp = s.hp < s.maxHp || this.g.map?.kind === 'mine' || this.g.map?.kind === 'island';
    this.hpBar.classList.toggle('hidden', !showHp);
  }

  todayLine() {
    const s = this.g.s; const f = festivalOn(s.season, s.day);
    const b = Object.keys(BIRTHDAYS).find((id) => BIRTHDAYS[id][0] === s.season && BIRTHDAYS[id][1] === s.day);
    const parts: string[] = [];
    if (f) parts.push(`${f.icon} ${f.name}`);
    if (b) parts.push(`🎂 ${NPC_BY_ID[b].name}`);
    return parts.length ? `<div class="loc" style="color:#a0402a">${esc(parts.join(' · '))}</div>` : '';
  }

  renderHotbar() {
    const s = this.g.s;
    this.hotbar.innerHTML = '';
    for (let i = 0; i < 12; i++) {
      const st = s.inv[i];
      const d = el('div', 'slot' + (i === s.slot ? ' sel' : ''));
      d.appendChild(el('span', 'k', i < 9 ? String(i + 1) : i === 9 ? '0' : i === 10 ? '-' : '='));
      if (st) {
        const img = document.createElement('img'); img.className = 'icon'; img.src = itemIconURL(st.id, ITEMS[st.id]?.tool ? s.tools[ITEMS[st.id].tool!] || 0 : 0); d.appendChild(img);
        if (st.n > 1) d.appendChild(el('span', 'n', String(st.n)));
      }
      d.onclick = () => { s.slot = i; this.renderHotbar(); };
      this.hotbar.appendChild(d);
    }
    const cur = s.inv[s.slot];
    this.itemName.textContent = cur ? this.g.itemLabel(cur.id) : '';
    this.itemName.style.opacity = '1';
    clearTimeout(this.nameTimer);
    this.nameTimer = window.setTimeout(() => (this.itemName.style.opacity = '0'), 1800);
  }

  // ---------- Dialog ----------
  dialog(speaker: string, text: string | string[], opts: DialogOpts = {}) {
    this.speaker = speaker;
    this.pages = (Array.isArray(text) ? text : [text]).map((t) => this.g.fill(t));
    this.page = 0; this.shown = 0; this.dopts = opts; this.focusIdx = 0;
    this.dialogEl.classList.remove('hidden');
    this.renderDialog();
  }
  private renderDialog() {
    const o = this.dopts;
    const txt = this.pages[this.page] || '';
    const last = this.page === this.pages.length - 1;
    const full = this.shown >= txt.length;
    let h = '';
    if (o.portrait) h += `<div class="portrait"><img src="${o.portrait}"><div class="who">${esc(this.speaker)}</div>${o.hearts !== undefined ? `<div class="hearts">${'♥'.repeat(o.hearts)}<span style="color:#c9b08a">${'♥'.repeat(Math.max(0, 10 - o.hearts))}</span></div>` : ''}${o.sub ? `<div style="font-size:11px;opacity:.7">${esc(o.sub)}</div>` : ''}</div>`;
    h += `<div style="flex:1">${!o.portrait && this.speaker ? `<div style="font-weight:bold;margin-bottom:4px">${esc(this.speaker)}</div>` : ''}<div class="text">${esc(txt.slice(0, Math.floor(this.shown)))}</div><div class="choices"></div></div>`;
    if (!(last && o.choices && full)) h += `<div class="more">${full ? '▼ click / space' : ''}</div>`;
    this.dialogEl.innerHTML = h;
    if (last && full && o.choices) {
      const box = this.dialogEl.querySelector('.choices')!;
      o.choices.forEach((c, i) => {
        const b = el('button', 'btn' + (i === this.focusIdx ? ' focus' : ''), esc(c.label)) as HTMLButtonElement;
        b.disabled = !!c.disabled;
        b.onclick = (e) => { e.stopPropagation(); this.choose(i); };
        box.appendChild(b);
      });
    }
  }
  private choose(i: number) {
    const c = this.dopts.choices?.[i]; if (!c || c.disabled) return;
    this.g.audio.sfx('menu');
    this.dialogEl.classList.add('hidden');
    const close = this.dopts.onClose; this.dopts = {};
    c.fn?.();
    if (!this.dialogOpen()) close?.();
  }
  advance() {
    const txt = this.pages[this.page] || '';
    if (this.shown < txt.length) { this.shown = txt.length; this.renderDialog(); return; }
    if (this.page < this.pages.length - 1) { this.page++; this.shown = 0; this.renderDialog(); return; }
    if (this.dopts.choices) return;
    this.dialogEl.classList.add('hidden');
    const cb = this.dopts.onClose; this.dopts = {};
    cb?.();
  }

  // ---------- Per-frame UI input ----------
  update(dt: number) {
    const inp = this.g.input;
    if (!this.summaryEl.classList.contains('hidden')) {
      if (inp.wasPressed(' ', 'enter', 'e', 'escape')) (this.summaryEl.querySelector('button') as HTMLButtonElement)?.click();
      return;
    }
    if (this.dialogOpen()) {
      const txt = this.pages[this.page] || '';
      if (this.shown < txt.length) {
        const before = Math.floor(this.shown);
        this.shown = Math.min(txt.length, this.shown + dt * this.g.settings.text);
        if (Math.floor(this.shown) !== before) { if (before % 3 === 0) this.g.audio.sfx('talk'); this.renderDialog(); }
      }
      const ch = this.dopts.choices;
      const last = this.page === this.pages.length - 1 && this.shown >= txt.length;
      if (ch && last) {
        if (inp.wasPressed('arrowdown', 's')) { this.focusIdx = (this.focusIdx + 1) % ch.length; this.renderDialog(); }
        if (inp.wasPressed('arrowup', 'w')) { this.focusIdx = (this.focusIdx + ch.length - 1) % ch.length; this.renderDialog(); }
        if (inp.wasPressed(' ', 'enter', 'e')) this.choose(this.focusIdx);
        if (inp.wasPressed('escape')) { const idx = ch.findIndex((c) => /cancel|no|leave|never|not now|close/i.test(c.label)); if (idx >= 0) this.choose(idx); }
      } else if (inp.wasPressed(' ', 'enter', 'e', 'escape')) this.advance();
      return;
    }
    if (!this.panelEl.classList.contains('hidden')) {
      const k = this.panelKind;
      if (inp.wasPressed('escape') || (inp.wasPressed('m') && k === 'map') || (inp.wasPressed('i') && k === 'inv') || (inp.wasPressed('j') && k === 'journal') || (inp.wasPressed('r') && k === 'rel') || (inp.wasPressed('h') && k === 'help') || (inp.wasPressed('c') && k === 'cal') || (inp.wasPressed('k') && k === 'craft')) { this.closePanel(); return; }
      // keyboard / controller navigation over the panel's buttons
      const els = Array.from(this.panelEl.querySelectorAll<HTMLElement>('button.btn:not(:disabled), .slot, input[type=range]'));
      if (els.length) {
        const cols = k === 'inv' ? 12 : 1;
        let mv = 0;
        if (inp.wasPressed('s', 'arrowdown')) mv = cols; if (inp.wasPressed('w', 'arrowup')) mv = -cols;
        if (inp.wasPressed('d', 'arrowright')) mv = 1; if (inp.wasPressed('a', 'arrowleft')) mv = -1;
        const cur = els[this.panelFocus];
        if (mv && cur instanceof HTMLInputElement && (mv === 1 || mv === -1)) { cur.value = String(+cur.value + mv * +(cur.step || 1)); cur.dispatchEvent(new Event('input')); mv = 0; }
        if (mv) {
          this.panelFocus = Math.max(0, Math.min(els.length - 1, (this.panelFocus < 0 ? 0 : this.panelFocus + mv)));
          els.forEach((e, i) => e.classList.toggle('focus', i === this.panelFocus));
          els[this.panelFocus].scrollIntoView({ block: 'nearest' });
        }
        if (inp.wasPressed('e', 'enter') && els[this.panelFocus]) { const keep = this.panelFocus; els[this.panelFocus].click(); this.panelFocus = keep; this.refocus(); }
      }
      return;
    }
  }

  // ---------- Panels ----------
  private openPanel(kind: string, title: string) {
    this.panelKind = kind;
    this.panelEl.classList.remove('hidden');
    this.panelEl.innerHTML = `<h2><span>${esc(title)}</span><span class="close">✕</span></h2><div class="tabs"></div><div class="body"></div>`;
    (this.panelEl.querySelector('.close') as HTMLElement).onclick = () => this.closePanel();
    return this.panelEl.querySelector('.body') as HTMLElement;
  }
  closePanel() { this.panelEl.classList.add('hidden'); this.panelKind = ''; this.pick = -1; this.panelFocus = -1; this.renderHotbar(); this.updateHUD(); }
  refocus() {
    const els = Array.from(this.panelEl.querySelectorAll<HTMLElement>('button.btn:not(:disabled), .slot, input[type=range]'));
    els.forEach((e, i) => e.classList.toggle('focus', i === this.panelFocus));
  }

  // ---------- Tutorial box ----------
  tutEl: HTMLElement | null = null;
  tutorial() {
    const i = this.g.s?.flags?.tut;
    if (i === undefined || i < 0 || i >= GD.TUT_STEPS.length) { this.tutEl?.remove(); this.tutEl = null; return; }
    if (!this.tutEl) { this.tutEl = el('div', 'box'); this.tutEl.id = 'tutorial'; this.root.appendChild(this.tutEl); }
    const st = GD.TUT_STEPS[i];
    const dots = GD.TUT_STEPS.map((_, k) => `<span class="tdot${k < i ? ' done' : k === i ? ' cur' : ''}"></span>`).join('');
    this.tutEl.innerHTML = `<div class="ttop"><b>🌱 Farm tutorial</b><span>${i + 1}/${GD.TUT_STEPS.length}</span></div><div class="tdots">${dots}</div>
      <div class="ttitle">${esc(st.title)}</div><div class="ttext">${esc(st.text)}</div><button class="btn tskip">Skip tutorial</button>`;
    (this.tutEl.querySelector('.tskip') as HTMLElement).onclick = () => GD.skipTutorial(this.g);
  }

  // ---------- Town map ----------
  openMap(tab?: string) {
    const g = this.g;
    const areas: [string, string][] = [['town', 'Town'], ['farm', 'Your Farm'], ['beach', 'Beach'], ['forest', 'Forest'], ['mountain', 'Mountain'], ['station', 'Station']];
    const cur = tab || (areas.some(([id]) => id === g.map.id) ? g.map.id : g.map.id === 'house' || g.map.id === 'coop' || g.map.id === 'barn' ? 'farm' : 'town');
    const body = this.openPanel('map', '🗺️ Map of Driftwood Hollow');
    const tabs = this.panelEl.querySelector('.tabs')!;
    for (const [id, nm] of areas) { const b = el('button', 'btn' + (id === cur ? ' active' : ''), nm) as HTMLButtonElement; b.onclick = () => this.openMap(id); tabs.appendChild(b); }
    const m = g.world.get(cur);
    const ts = Math.max(3, Math.min(9, Math.floor(Math.min(760 / m.w, 470 / m.h))));
    const cv = document.createElement('canvas'); cv.width = m.w * ts; cv.height = m.h * ts; cv.className = 'mapcv';
    const c = cv.getContext('2d')!;
    const TILE_COL: Record<number, string> = { 1: '#7cc45e', 2: '#74bc56', 11: '#86ca66', 21: '#5aa048', 3: '#d8b47e', 20: '#b8b0a4', 4: '#f0dca0', 5: '#4a8ad8', 6: '#6ab8e0', 19: '#2a62b0', 7: '#b07a45', 9: '#8a5a32', 10: '#8a7a6a', 26: '#8a7a6a', 12: '#a8794a', 22: '#a8794a', 13: '#9a9088', 14: '#c8c4bc', 25: '#a8d8f8' };
    const season = g.s.season;
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      let col = TILE_COL[m.tiles[y * m.w + x]] || '#555';
      if (season === 3 && [1, 2, 11, 21].includes(m.tiles[y * m.w + x])) col = '#e4ecf0';
      c.fillStyle = col; c.fillRect(x * ts, y * ts, ts, ts);
    }
    const labels: { x: number; y: number; text: string }[] = [];
    const NAMES: Record<string, string> = { store: 'Larkspur Provisions (seeds)', cafe: 'Kettle & Crumb (café)', forge: 'Ember Forge (tools)', clinic: 'Clinic', manor: "Mayor's Manor", museum: 'Museum', school: 'School', carpenter: 'Oakhart Builds', boatshop: 'Barnacle Bait & Boats', ranch: 'Meadowlark Ranch (animals)', house: 'Your cabin', coop: 'Coop', barn: 'Barn', home_ellis: "Ellis's house", home_wren: 'The Finch family', home_rowan: "Rowan's house", home_goldie: "Goldie's hut", home_hob: "Hob's cabin" };
    for (const o of m.objs) {
      const X = o.x * ts, Y = o.y * ts;
      if (o.kind === 'tree') { c.fillStyle = season === 2 ? '#c06a2a' : '#2e6a32'; c.beginPath(); c.arc(X + ts / 2, Y + ts / 2, ts * 0.55, 0, Math.PI * 2); c.fill(); }
      else if (o.kind === 'building') {
        c.fillStyle = o.data?.style === 'fishpond' ? '#4a8ad8' : '#c8584a'; c.fillRect(X, Y, o.w * ts, o.h * ts);
        c.strokeStyle = '#3a2010'; c.lineWidth = 1; c.strokeRect(X + 0.5, Y + 0.5, o.w * ts - 1, o.h * ts - 1);
        const nm = o.data?.to ? NAMES[o.data.to] : o.data?.style === 'fishpond' ? 'Fish pond' : o.data?.locked ? '' : '';
        if (nm) labels.push({ x: X + (o.w * ts) / 2, y: Y - 3, text: nm });
      }
      else if (o.kind === 'mine_entrance') { c.fillStyle = '#1a1210'; c.fillRect(X, Y, o.w * ts, o.h * ts); labels.push({ x: X + o.w * ts / 2, y: Y - 3, text: 'The Mines' }); }
      else if (o.kind === 'fountain' || o.kind === 'statue' || o.kind === 'board') { c.fillStyle = '#e8e4dc'; c.fillRect(X, Y, o.w * ts, o.h * ts); }
      else if (o.kind === 'boat' && o.data?.dock) { c.fillStyle = '#8a5a30'; c.fillRect(X, Y, o.w * ts, o.h * ts); labels.push({ x: X + ts, y: Y - 3, text: 'Boat' }); }
      else if (o.kind === 'rock' || o.kind === 'boulder') { c.fillStyle = '#9a9a9a'; c.fillRect(X + 1, Y + 1, o.w * ts - 2, o.h * ts - 2); }
    }
    // exits to other areas
    const exits = new Map<string, { x: number; y: number; n: number }>();
    for (const w of m.warps) {
      if (!['town', 'farm', 'beach', 'forest', 'mountain', 'station'].includes(w.to)) continue;
      const e = exits.get(w.to) || { x: 0, y: 0, n: 0 }; e.x += w.x; e.y += w.y; e.n++; exits.set(w.to, e);
    }
    const nice: Record<string, string> = { town: 'Town', farm: 'Farm', beach: 'Beach', forest: 'Forest', mountain: 'Mountain', station: 'Station' };
    for (const [to, e] of exits) labels.push({ x: (e.x / e.n) * ts + ts / 2, y: (e.y / e.n) * ts + (e.y / e.n < m.h / 2 ? ts * 3 : -ts), text: `➜ ${nice[to]}` });
    // villagers out and about on this map
    for (const n of g.npcs) if (n.map === cur) { c.fillStyle = n.def.look.shirt; c.beginPath(); c.arc(n.x / 16 * ts, (n.y - 6) / 16 * ts, Math.max(2, ts * 0.45), 0, Math.PI * 2); c.fill(); c.strokeStyle = '#fff'; c.stroke(); }
    // labels
    c.font = `bold ${Math.max(10, ts + 3)}px Trebuchet MS, sans-serif`; c.textAlign = 'center';
    for (const l of labels) {
      const hw = c.measureText(l.text).width / 2 + 3;
      const lx = Math.max(hw, Math.min(cv.width - hw, l.x)), ly = Math.max(14, Math.min(cv.height - 4, l.y));
      c.lineWidth = 3; c.strokeStyle = 'rgba(40,24,10,0.9)'; c.strokeText(l.text, lx, ly); c.fillStyle = '#fff7e0'; c.fillText(l.text, lx, ly);
    }
    // you are here
    if (g.map.id === cur) {
      const px = g.player.x / 16 * ts, py = (g.player.y - 6) / 16 * ts;
      c.fillStyle = '#e83a3a'; c.beginPath(); c.arc(px, py, Math.max(3, ts * 0.7), 0, Math.PI * 2); c.fill(); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke();
      c.lineWidth = 3; c.strokeStyle = 'rgba(40,24,10,0.9)'; c.strokeText('You', px, py - ts - 2); c.fillStyle = '#fff'; c.fillText('You', px, py - ts - 2);
    }
    const wrap = el('div'); wrap.style.cssText = 'overflow:auto;text-align:center'; wrap.appendChild(cv); body.appendChild(wrap);
    const here = g.npcs.filter((n) => n.map === cur).map((n) => `<span style="white-space:nowrap"><span class="mdot" style="background:${n.def.look.shirt}"></span>${esc(n.def.name)}</span>`).join(' ');
    body.appendChild(el('div', 'desc', `${here ? `<b>Villagers here now:</b> ${here}` : 'No villagers here right now.'}<br><small>Press M to close. The red dot is you. Arrows show where paths lead.</small>`));
  }

  // ---------- Calendar ----------
  openCalendar(season = this.g.s.season) {
    const s = this.g.s; this.calSeason = season;
    GD.tutEvent(this.g, 'calendar');
    const body = this.openPanel('cal', `📅 ${SEASONS[season]} — Year ${s.year}`);
    const tabs = this.panelEl.querySelector('.tabs')!;
    SEASONS.forEach((nm, i) => { const b = el('button', 'btn' + (i === season ? ' active' : ''), nm) as HTMLButtonElement; b.onclick = () => this.openCalendar(i); tabs.appendChild(b); });
    const grid = el('div', 'cal');
    for (const d of DAYS) grid.appendChild(el('div', 'calhead', d));
    for (let day = 1; day <= 28; day++) {
      const f = festivalOn(season, day);
      const bId = Object.keys(BIRTHDAYS).find((id) => BIRTHDAYS[id][0] === season && BIRTHDAYS[id][1] === day);
      const today = season === s.season && day === s.day;
      const past = season < s.season || (season === s.season && day < s.day);
      const cell = el('div', 'calday' + (today ? ' today' : '') + (past ? ' past' : '') + (f ? ' fest' : ''));
      let h = `<div class="dn">${day}</div>`;
      if (f) h += `<div class="ev">${f.icon} ${esc(f.name)}</div>`;
      if (bId) h += `<div class="ev"><img src="${portraitURL(NPC_BY_ID[bId].look, bId)}" style="width:18px;height:18px;vertical-align:middle;border-radius:3px"> ${esc(NPC_BY_ID[bId].name.replace('Mayor ', '').replace('Dr. ', '').replace('Captain ', '').replace('Old ', ''))}</div>`;
      if (season === 3 && day === 25 && s.season === 3 && s.day >= 18) h += `<div class="ev">🎁 Santa for ${esc(NPC_BY_ID[SZ.santaFor(s)].name)}</div>`;
      cell.innerHTML = h;
      cell.title = f ? f.desc : bId ? `${NPC_BY_ID[bId].name}'s birthday` : '';
      cell.onclick = () => { if (f || bId) this.calInfo(f, bId); };
      grid.appendChild(cell);
    }
    body.appendChild(grid);
    const info = el('div', 'desc'); info.id = 'calinfo';
    info.innerHTML = 'Click a highlighted day for details.';
    body.appendChild(info);
    const thr = thrivingIn(season);
    const grows = Object.values(CROPS).filter((c) => c.seasons.includes(season) && c.best !== season && c.id !== 'glowmelon');
    const icons = (list: typeof thr) => list.map((c) => `<span style="white-space:nowrap"><img class="icon" style="width:20px;height:20px;vertical-align:middle" src="${itemIconURL(c.id)}"> ${esc(c.name)}</span>`).join(' &nbsp;');
    body.appendChild(el('div', 'note', `<b>🌱 ${SEASONS[season]} almanac</b><br>✨ <b>Thriving</b> (faster growth, bigger harvests): ${icons(thr) || 'none'}<br>🌿 <b>Also grows</b> (but slower): ${icons(grows) || 'none'}`));
  }
  calInfo(f: any, bId?: string) {
    const box = this.panelEl.querySelector('#calinfo'); if (!box) return;
    let h = '';
    if (f) h += `<b>${f.icon} ${esc(f.name)}</b><br>${esc(f.desc)}<br>`;
    if (bId) { const n = NPC_BY_ID[bId]; const known = n.loves.filter((id) => this.g.s.flags[`gk_${bId}_${id}`]); h += `<b>🎂 ${esc(n.name)}'s birthday.</b> Birthday gifts count triple and don't use up the weekly limit.${known.length ? ` Known loves: ${known.map(itemName).join(', ')}.` : ''}`; }
    box.innerHTML = h;
  }

  // ---------- Cooking & crafting ----------
  private recipeList(kind: 'cook' | 'craft') {
    const g = this.g, s = g.s;
    const list = kind === 'cook' ? SZ.COOKING : SZ.CRAFTING;
    const body = this.openPanel(kind, kind === 'cook' ? '🍳 Cooking' : '🔨 Crafting');
    if (kind === 'cook') body.appendChild(el('div', '', '<small>Cook meals at your stove. Learn new recipes from villagers as your friendships grow.</small>'));
    else body.appendChild(el('div', '', '<small>Craft anywhere. Sprinklers water crops each morning, scarecrows keep crows away, compost boosts a crop.</small>'));
    for (const r of list) {
      const known = kind === 'craft' || s.recipes.includes(r.id);
      const row = el('div', 'shoprow');
      if (!known) { row.innerHTML = `<img class="icon" src="${itemIconURL(r.out)}" style="filter:brightness(0);opacity:.4"><div class="nm">???<small>Learn from: ${esc(r.learn || '?')}</small></div>`; body.appendChild(row); continue; }
      const it = ITEMS[r.out];
      const ing = r.ing.map(([t, n]) => { const have = SZ.ingCount(g, t); return `<span style="white-space:nowrap;color:${have >= n ? '#3a7a2a' : '#b0402a'}"><img class="icon" style="width:18px;height:18px;vertical-align:middle" src="${itemIconURL(SZ.ingIcon(t))}"> ${n} ${esc(SZ.ingName(t))} (${have})</span>`; }).join(' &nbsp;');
      row.innerHTML = `<img class="icon" src="${itemIconURL(r.out)}"><div class="nm">${esc(it.name)}${r.n ? ` ×${r.n}` : ''}${it.energy ? ` <small style="display:inline;color:#3a8a3a">+${it.energy}E</small>` : ''}<small>${ing}</small></div>`;
      const b = el('button', 'btn', kind === 'cook' ? 'Cook' : 'Craft') as HTMLButtonElement;
      b.disabled = !SZ.canMake(g, r);
      b.onclick = () => { SZ.make(g, r, kind); this.recipeList(kind); };
      row.appendChild(b); body.appendChild(row);
    }
  }
  openCooking() { this.recipeList('cook'); }
  openCrafting() { this.recipeList('craft'); }

  // ---------- Settings ----------
  openSettings() {
    const g = this.g; const st = g.settings;
    const body = this.openPanel('settings', '⚙️ Settings');
    const slider = (label: string, val: number, min: number, max: number, step: number, fmt: (v: number) => string, on: (v: number) => void) => {
      const row = el('div', 'shoprow');
      row.innerHTML = `<div class="nm">${label}</div><div class="pr" style="min-width:60px">${fmt(val)}</div>`;
      const inp = document.createElement('input'); inp.type = 'range'; inp.min = String(min); inp.max = String(max); inp.step = String(step); inp.value = String(val); inp.style.width = '220px';
      inp.oninput = () => { on(+inp.value); (row.querySelector('.pr') as HTMLElement).textContent = fmt(+inp.value); g.applySettings(); };
      row.insertBefore(inp, row.lastChild); body.appendChild(row);
    };
    const pct = (v: number) => `${Math.round(v * 100)}%`;
    slider('🎵 Music volume', st.music, 0, 1, 0.05, pct, (v) => (st.music = v));
    slider('🔊 Sound effects volume', st.sfx, 0, 1, 0.05, pct, (v) => { st.sfx = v; g.audio.sfx('menu'); });
    slider('💬 Text speed', st.text, 20, 200, 10, (v) => (v >= 200 ? 'Instant' : v < 45 ? 'Slow' : v < 100 ? 'Normal' : 'Fast'), (v) => (st.text = v >= 200 ? 9999 : v));
    const row = el('div', 'shoprow'); row.innerHTML = '<div class="nm">⌨️ Show controls hint (top-left)</div>';
    const b = el('button', 'btn', st.hint ? 'On' : 'Off') as HTMLButtonElement;
    b.onclick = () => { st.hint = !st.hint; b.textContent = st.hint ? 'On' : 'Off'; g.applySettings(); };
    row.appendChild(b); body.appendChild(row);
    body.appendChild(el('div', 'note', '🎮 <b>Controller:</b> Left stick / D-pad move · <b>A</b> interact & confirm · <b>X</b> use tool · <b>B</b> back / menu · <b>Y</b> backpack · <b>LB/RB</b> hotbar · <b>Select</b> journal. In menus, the D-pad moves between buttons and A presses them.'));
  }

  openInventory() {
    const s = this.g.s;
    const body = this.openPanel('inv', `Backpack — ${s.gold.toLocaleString()}g`);
    const grid = el('div', 'grid');
    const desc = el('div', 'desc', 'Click an item, then click another slot to move it. The top row is your hotbar.');
    for (let i = 0; i < s.invSize; i++) {
      const st = s.inv[i];
      const d = el('div', 'slot' + (i === this.pick ? ' pick' : '') + (i === s.slot ? ' sel' : ''));
      if (i < 12) d.style.marginBottom = '0';
      if (st) {
        const img = document.createElement('img'); img.className = 'icon'; img.src = itemIconURL(st.id, ITEMS[st.id]?.tool ? s.tools[ITEMS[st.id].tool!] || 0 : 0); d.appendChild(img);
        if (st.n > 1) d.appendChild(el('span', 'n', String(st.n)));
        d.onmouseenter = () => { const it = ITEMS[st.id]; desc.innerHTML = `<b>${esc(this.g.itemLabel(st.id))}</b>${it.sell ? ` <span style="color:#9a6a10">(sells ${it.sell}g)</span>` : ''}${it.energy ? ` <span style="color:#3a8a3a">+${it.energy} energy</span>` : ''}<br>${esc(it.desc || '')}`; };
      }
      d.onclick = () => {
        if (this.pick < 0) { if (st) this.pick = i; }
        else { const a = s.inv[this.pick]; s.inv[this.pick] = s.inv[i]; s.inv[i] = a; this.pick = -1; }
        this.openInventory();
      };
      grid.appendChild(d);
      if (i === 11) { grid.appendChild(el('div', '', '')).setAttribute('style', 'grid-column: 1 / -1; height: 6px; border-bottom: 2px dashed #c9a06a'); }
    }
    body.appendChild(grid);
    body.appendChild(desc);
    const row = el('div'); row.style.cssText = 'display:flex;gap:8px;margin-top:10px;flex-wrap:wrap';
    const trash = el('button', 'btn', '🗑 Trash selected') as HTMLButtonElement;
    trash.disabled = this.pick < 0 || ITEMS[s.inv[this.pick]?.id || '']?.cat === 'tool';
    trash.onclick = () => { if (this.pick >= 0) { s.inv[this.pick] = null; this.pick = -1; this.openInventory(); } };
    const sort = el('button', 'btn', '↕ Tidy backpack') as HTMLButtonElement;
    sort.onclick = () => { this.g.sortInventory(); this.openInventory(); };
    row.append(trash, sort);
    const tl = el('div', '', `<small>Tools: ${['hoe', 'can', 'axe', 'pick', 'rod', 'sword'].map((t) => `${ITEMS[t].name} <b>${['Basic', 'Copper', 'Iron', 'Gold'][s.tools[t] || 0]}</b>`).join(' · ')}</small>`);
    tl.style.marginTop = '8px';
    body.append(row, tl);
  }

  openShop(id: string) {
    this.shopId = id;
    const shop = SHOPS[id]; const s = this.g.s;
    const body = this.openPanel('shop', `${shop.name} — ${s.gold.toLocaleString()}g`);
    const tabs = this.panelEl.querySelector('.tabs')!;
    for (const t of ['buy', 'sell'] as const) {
      const b = el('button', 'btn' + (this.shopTab === t ? ' active' : ''), t === 'buy' ? 'Buy' : 'Sell') as HTMLButtonElement;
      b.onclick = () => { this.shopTab = t; this.openShop(id); };
      tabs.appendChild(b);
    }
    tabs.appendChild(el('span', '', '<small style="opacity:.6;align-self:center">Shift-click buys 5</small>'));
    if (this.shopTab === 'buy') {
      for (const e of shop.stock(s)) {
        const info = this.entryInfo(e);
        if (!info) continue;
        const row = el('div', 'shoprow');
        row.innerHTML = `<img class="icon" src="${itemIconURL(info.icon, info.lvl)}"><div class="nm">${esc(info.name)}<small>${esc(info.desc)}</small></div><div class="pr">${info.price ? info.price.toLocaleString() + 'g' : ''}</div>`;
        const b = el('button', 'btn', info.btn || 'Buy') as HTMLButtonElement;
        b.disabled = !!info.disabled;
        b.onclick = (ev) => { this.g.buyEntry(e, (ev as MouseEvent).shiftKey ? 5 : 1); this.openShop(id); };
        row.appendChild(b);
        body.appendChild(row);
      }
    } else {
      let any = false;
      s.inv.forEach((st, i) => {
        if (!st) return; const it = ITEMS[st.id]; if (!it || !it.sell || it.cat === 'tool') return;
        any = true;
        const row = el('div', 'shoprow');
        row.innerHTML = `<img class="icon" src="${itemIconURL(st.id)}"><div class="nm">${esc(it.name)} ×${st.n}<small>${esc(it.cat)}</small></div><div class="pr">${this.g.sellPrice(st.id)}g ea</div>`;
        const b1 = el('button', 'btn', 'Sell 1') as HTMLButtonElement; b1.onclick = () => { this.g.sellSlot(i, 1); this.openShop(id); };
        const b2 = el('button', 'btn', 'Sell all') as HTMLButtonElement; b2.onclick = () => { this.g.sellSlot(i, st.n); this.openShop(id); };
        row.append(b1, b2); body.appendChild(row);
      });
      if (!any) body.appendChild(el('div', 'note', 'Nothing to sell.'));
    }
  }

  entryInfo(e: Entry): { name: string; desc: string; price: number; icon: string; lvl?: number; disabled?: boolean; btn?: string } | null {
    const s = this.g.s;
    switch (e.kind) {
      case 'item': { const it = ITEMS[e.id]; return { name: it.name, desc: it.desc || it.cat, price: e.price, icon: e.id, disabled: s.gold < e.price }; }
      case 'upgrade': {
        const lvl = s.tools[e.tool] || 0;
        if (lvl >= 3) return { name: `${ITEMS[e.tool].name} (Gold)`, desc: 'Fully upgraded!', price: 0, icon: e.tool, lvl: 3, disabled: true, btn: 'Max' };
        if (e.tool === 'sword' && !this.g.has('sword')) return null;
        if (e.tool === 'rod' && !this.g.has('rod')) return null;
        const u = TOOL_UPGRADES[lvl];
        const have = this.g.count(u.ore);
        return { name: `Upgrade ${ITEMS[e.tool].name} → ${u.name}`, desc: `Needs 5 ${itemName(u.ore)} (you have ${have}). ${this.g.toolPerk(e.tool, lvl + 1)}`, price: u.gold, icon: e.tool, lvl: lvl + 1, disabled: s.gold < u.gold || have < 5, btn: 'Upgrade' };
      }
      case 'build': {
        const b = BUILDS[e.what]; const cur = this.g.buildLevel(e.what);
        const pending = s.pending.some((p) => p.what === e.what);
        const L = b.levels[e.what === 'house' ? cur + 1 : cur];
        if (!L) return { name: b.name, desc: 'Fully upgraded!', price: 0, icon: 'wood', disabled: true, btn: 'Done' };
        const mats = L.mats.map(([id, n]) => `${n} ${itemName(id)} (${this.g.count(id)})`).join(', ');
        const ok = s.gold >= L.gold && L.mats.every(([id, n]) => this.g.count(id) >= n);
        const verb = (e.what !== 'house' && cur === 0) ? 'Repair' : 'Upgrade';
        return { name: `${verb} ${b.name}`, desc: `${L.desc} Needs: ${mats || 'nothing'}.${pending ? ' (Under construction!)' : ''}`, price: L.gold, icon: e.what === 'pond' ? 'stone' : 'wood', disabled: !ok || pending, btn: pending ? 'Building…' : verb };
      }
      case 'animal': {
        const a = ANIMALS[e.type]; const lvl = a.home === 'coop' ? s.coopLvl : s.barnLvl;
        const n = s.animals.filter((x) => x.home === a.home).length;
        const cap = 4 * lvl;
        const icon = a.produce;
        let why = '';
        if (lvl < a.lvl) why = `Needs a ${a.lvl === 1 ? '' : a.lvl === 2 ? 'Big ' : 'Deluxe '}${a.home === 'coop' ? 'Coop' : 'Barn'}.`;
        else if (n >= cap) why = `Your ${a.home} is full.`;
        return { name: a.name, desc: `Produces ${itemName(a.produce)}${a.tool ? ` (use ${itemName(a.tool)})` : ''}. ${why}`, price: a.price, icon, disabled: !!why || s.gold < a.price };
      }
      case 'pet': return { name: e.type === 'cat' ? 'Cat' : 'Dog', desc: s.pet ? 'You already have a pet. They are enough. They are perfect.' : 'A loyal companion for the farm. Pet daily!', price: 500, icon: 'chair', disabled: !!s.pet || s.gold < 500 };
      case 'unique': {
        if (e.id === 'boat') return { name: 'Sailboat', desc: s.boat ? 'Yours! It\'s moored at the end of the dock.' : 'Sail to the outer isles from the beach dock. New islands every day!', price: e.price, icon: 'driftwood', disabled: s.boat || s.gold < e.price };
        if (e.id === 'divegear') return { name: 'Diving Gear', desc: s.diveGear ? 'You own it. Look for bubbles in the water.' : 'Dive at bubbling spots to explore the seabed.', price: e.price, icon: 'pearl', disabled: s.diveGear || s.gold < e.price };
        if (e.id === 'backpack') return { name: 'Big Backpack', desc: 'Upgrade to 36 inventory slots.', price: e.price, icon: 'fiber', disabled: s.gold < e.price };
      }
    }
    return null;
  }

  openRelationships() {
    const s = this.g.s;
    const body = this.openPanel('rel', 'Relationships');
    for (const n of NPCS) {
      const r = s.rel[n.id];
      const hh = hearts(r.pts);
      const known = (n.loves.concat(n.likes)).filter((id) => s.flags[`gk_${n.id}_${id}`]);
      const row = el('div', 'relrow');
      row.innerHTML = `<img src="${r.met ? portraitURL(n.look, n.id) : ''}" style="${r.met ? '' : 'filter:brightness(0)'}">
        <div style="flex:1"><b>${r.met ? esc(n.name) : '???'}</b>${r.married ? '<span class="tag">Spouse 💍</span>' : r.dating ? '<span class="tag">Dating ♥</span>' : n.romance ? '<span class="tag" style="background:#e0d0ff">Single</span>' : ''}
        <div><small>${esc(n.title)}</small>${r.met && familyOf(n.id).length ? ` <small style="color:#7a4a8a">· 👪 ${esc(familyOf(n.id).join(' · '))}</small>` : ''}</div>
        <div class="heart">${'♥'.repeat(hh)}<span class="heart off">${'♥'.repeat(10 - hh)}</span></div>
        <small>${r.talked ? '💬 Talked today' : '💬 Not talked today'} · 🎁 ${r.gifts}/2 gifts this week${known.length ? ` · Known likes: ${known.map(itemName).join(', ')}` : ''}</small></div>`;
      body.appendChild(row);
    }
  }

  openJournal() {
    const s = this.g.s;
    const body = this.openPanel('journal', 'Journal');
    const add = (h: string) => body.appendChild(el('div', 'note', h));
    add(`<b>${SEASONS[s.season]} ${s.day}, Year ${s.year}</b> — Today: ${WEATHER_ICON[s.weather]} · Tomorrow: ${WEATHER_ICON[s.tomorrow]}<br><small>Farm: ${esc(s.farm)} · Deepest mine floor: ${s.mineDeepest} · Islands explored: ${s.stats.islands} · Stars caught: ${s.stats.stars} · Fish caught: ${s.stats.fish} · Total earned: ${s.stats.earned.toLocaleString()}g</small>`);
    const upcoming = FESTIVALS.map((f) => ({ f, d: ((f.season - s.season + 4) % 4) * 28 + f.day - s.day })).filter((x) => x.d >= 0).sort((a, b) => a.d - b.d)[0] || null;
    if (upcoming) add(`📅 <b>Next festival:</b> ${upcoming.f.icon} ${esc(upcoming.f.name)} ${upcoming.d === 0 ? '<b>is today!</b>' : `in ${upcoming.d} day${upcoming.d > 1 ? 's' : ''}`}. <small>${esc(upcoming.f.desc)}</small>`);
    add(`🏛️ <b>Museum:</b> ${s.museum.filter(Boolean).length}/16 exhibits donated. · 📖 Recipes known: ${s.recipes.length}/${SZ.COOKING.length}`);
    body.appendChild(el('h3', '', 'Quests'));
    const q = s.quest;
    if (q && !q.done) add(`📋 <b>Help Wanted:</b> ${esc(NPC_BY_ID[q.npc].name)} needs ${q.qty} ${esc(itemName(q.item))} (you have ${this.g.count(q.item)}). Reward: ${q.reward}g. <small>Deliver at the town notice board.</small>`);
    else add('📋 No open requests. Check the town notice board each morning.');
    if (s.flags.underpantsQuest && !s.flags.underpantsReturned) add(`🩲 <b>A Delicate Matter:</b> Find Mayor Bramble's lucky underpants somewhere in the mines. ${s.flags.underpantsFound ? 'Found! Return them to the Mayor (discreetly).' : 'He was vague about the floor. Suspiciously vague. Try the shallow floors.'}`);
    if (s.flags.lanternQuest && !s.flags.lanternReturned) add(`🏮 <b>Hob's Lantern:</b> "Under the lone stone by the lake, on the sunrise side." ${s.flags.lanternFound ? 'Found! Return it to Hob.' : ''}`);
    if (s.flags.greebRead && !s.flags.greebDone) add(`🎩 <b>The Founder's Riddle:</b> "Bring me that which is a fruit, yet sits in a salad." — Statue of Founder Greeb`);
    if (s.flags.grottoHint && !s.flags.opened_grotto) add('💧 <b>Behind the Falls:</b> The rock beside the forest waterfall looks oddly smooth...');
    body.appendChild(el('h3', '', 'Secret Creatures'));
    for (const [id, c] of Object.entries(CREATURES)) {
      if (s.creatures[id]) add(`✨ <b>${c.name}</b> — befriended! <small>${c.perk}</small>`);
      else if (s.flags['hint_' + id]) add(`❓ <b>???</b> — <small>Wren says: "${esc(CREATURE_HINTS[id])}"</small>`);
      else add('❓ <b>???</b> — <small>Maybe someone in town knows something. Someone small and enthusiastic.</small>');
    }
  }

  openHelp() {
    const body = this.openPanel('help', 'How to Play');
    body.innerHTML = `
      <div class="note"><b>Controls</b><br>
      WASD / Arrows — move · Shift — walk slowly<br>
      Space / Left-click — use the held tool or item (on the highlighted tile)<br>
      E / Right-click — interact: talk, open doors, harvest, pick up, read signs<br>
      G — give the held item as a gift to the villager you're facing<br>
      F — eat the held food · 1-9, 0, -, = or mouse wheel — choose hotbar slot<br>
      I — backpack · M — town map · C — calendar · K — crafting · J — journal & quests · R — relationships · H — help · Esc — menu, settings & mute<br>
      🎮 Controllers work too: stick/D-pad move · A interact · X use tool · B back · Y backpack · LB/RB hotbar</div>
      <div class="note"><b>Seasons & thriving crops</b><br>Every crop has a season it <b>thrives</b> in ✨ (check the seed description or the calendar's almanac). Thriving crops grow faster and give bigger harvests. A crop planted in one of its other seasons grows a little slower, and crops wither when the season changes to one they can't grow in.</div>
      <div class="note"><b>Calendar, festivals & birthdays</b><br>Press C for the calendar. Driftwood Hollow celebrates New Year, Easter, Valentine's Day, Midsummer, a Fishing Derby, the Harvest Fair, Halloween, Christmas (with a Secret Santa!) and New Year's Eve. On festival days, head to the festival and talk to the host. Birthday gifts count triple.</div>
      <div class="note"><b>Cooking & crafting</b><br>Cook at the stove in your house. Villagers teach you new recipes as your friendship grows. Press K to craft sprinklers (auto-water), scarecrows (crows raid unprotected fields!), compost and garden lamps.</div>
      <div class="note"><b>Museum</b><br>Dig up wriggling spots with your hoe to find artifacts, and collect minerals in the mines. Donate them at the museum in town (east of the square) for rewards.</div>
      <div class="note"><b>Farming</b><br>Clear debris (axe for trees and stumps, pickaxe for rocks, scythe for weeds). Till soil with the hoe, plant seeds, and water every day. Rain waters for you. Harvest with E or the scythe. Put produce in the shipping bin by your house. It sells overnight.</div>
      <div class="note"><b>The right tool for the job</b><br>Big stumps need a Copper axe. Iron ore needs a Copper pickaxe, and gold and gems need Iron. Milk cows and goats with the Milk Pail. Shear sheep with Shears. Rowan at the Ember Forge upgrades tools with 5 ore and some coin.</div>
      <div class="note"><b>Days</b><br>Each day runs 6am–2am. Sleep in your bed to save and start a new day. Stay up past 2am and you'll pass out (and Dr. Juniper will bill you).</div>
      <div class="note"><b>Friends & romance</b><br>Talk to villagers every day and give gifts (2 per week). At 8 hearts with a single villager, give a Moonpetal Bouquet to start dating. At 10 hearts, a Tidebound Locket to propose (you'll need a bigger house).</div>
      <div class="note"><b>Adventure</b><br>Mine the mountain for ore and treasure (a lift every 5 floors). Buy a boat from Captain Silas to sail to new random islands every day. Buy diving gear to explore beneath the bubbles. Watch the night sky for shooting stars! And keep an eye out for secret creatures. Wren knows things.</div>`;
  }

  openMenu() {
    this.dialog('', 'Paused', {
      choices: [
        { label: 'Resume' },
        { label: 'Backpack (I)', fn: () => this.openInventory() },
        { label: 'Town map (M)', fn: () => this.openMap() },
        { label: 'Calendar (C)', fn: () => this.openCalendar() },
        { label: 'Crafting (K)', fn: () => this.openCrafting() },
        { label: 'Journal (J)', fn: () => this.openJournal() },
        { label: 'Relationships (R)', fn: () => this.openRelationships() },
        { label: 'How to play (H)', fn: () => this.openHelp() },
        { label: 'Settings', fn: () => this.openSettings() },
        { label: this.g.audio.muted ? 'Unmute sound' : 'Mute sound', fn: () => this.g.audio.setMuted(!this.g.audio.muted) },
        { label: 'Quit to title (progress saves when you sleep)', fn: () => location.reload() },
      ],
    });
  }

  choiceList(title: string, opts: Choice[]) {
    const body = this.openPanel('choice', title);
    for (const o of opts) {
      const b = el('button', 'btn', esc(o.label)) as HTMLButtonElement; b.disabled = !!o.disabled; b.style.margin = '4px';
      b.onclick = () => { this.closePanel(); o.fn?.(); };
      body.appendChild(b);
    }
  }

  // ---------- Day summary ----------
  showSummary(title: string, lines: string[], total: number, cb: () => void) {
    this.summaryEl.classList.remove('hidden');
    this.summaryEl.innerHTML = `<h2 style="margin:0 0 8px">${esc(title)}</h2>${lines.map((l) => `<div>${l}</div>`).join('')}<div style="margin-top:10px;font-weight:bold;font-size:20px;color:#9a6a10">${total ? `Earned: ${total.toLocaleString()}g` : ''}</div><div style="margin-top:12px"><button class="btn">Continue ▶</button></div>`;
    (this.summaryEl.querySelector('button') as HTMLButtonElement).onclick = () => { this.summaryEl.classList.add('hidden'); cb(); };
  }

  // ---------- Oxygen ----------
  oxygen(frac: number | null) {
    this.oxyEl.classList.toggle('hidden', frac === null);
    if (frac !== null) (this.oxyEl.firstChild as HTMLElement).style.width = `${Math.max(0, frac * 100)}%`;
  }

  // ---------- Fishing ----------
  fishShow(on: boolean) { this.fishEl.classList.toggle('hidden', !on); }
  fishDraw(f: { fishY: number; barY: number; barH: number; prog: number }) {
    const c = this.fishCanvas.getContext('2d')!;
    c.clearRect(0, 0, 60, 300);
    const gr = c.createLinearGradient(0, 0, 0, 300); gr.addColorStop(0, '#7ac4ec'); gr.addColorStop(1, '#2a5a9a');
    c.fillStyle = gr; c.fillRect(0, 0, 60, 300);
    c.fillStyle = 'rgba(120,230,120,0.75)'; c.fillRect(8, f.barY, 44, f.barH);
    c.strokeStyle = '#2a8a2a'; c.lineWidth = 2; c.strokeRect(8, f.barY, 44, f.barH);
    c.fillStyle = '#ffb03a'; c.beginPath(); c.ellipse(30, f.fishY, 11, 6, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(18, f.fishY); c.lineTo(10, f.fishY - 6); c.lineTo(10, f.fishY + 6); c.fill();
    c.fillStyle = '#1a1a1a'; c.fillRect(35, f.fishY - 2, 2, 2);
    const p = this.fishProg.getContext('2d')!;
    p.fillStyle = '#3a2a1a'; p.fillRect(0, 0, 14, 300);
    p.fillStyle = f.prog > 0.66 ? '#5ad04a' : f.prog > 0.33 ? '#e0c040' : '#e05a3a';
    p.fillRect(2, 300 - f.prog * 300, 10, f.prog * 300);
  }

  // ---------- Title ----------
  showTitle(onNew: (name: string, farm: string, look: Look, fav: string) => void, onContinue: () => void) {
    const t = el('div'); t.id = 'title';
    this.root.appendChild(t);
    const menu = () => {
      const logo = (word: string, off: number) => [...word].map((ch, i) => `<span style="animation-delay:${((i + off) * 0.09).toFixed(2)}s, ${(0.3 + (i + off) * 0.05).toFixed(2)}s">${ch}</span>`).join('');
      t.className = 'menu';
      t.innerHTML = `<h1 class="logo"><span class="word">${logo('Driftwood', 0)}</span> <span class="word">${logo('Hollow', 10)}</span></h1>
        <div class="sub">A new life, one train ride away.</div>
        <div class="box menu-box">
          ${hasSave() ? '<button class="btn big" id="cont">▶ Continue</button>' : ''}
          <button class="btn big" id="newg">🚂 New Game</button>
          <small style="opacity:.7;text-align:center">Best with sound on 🔊 · click anywhere to start the music</small>
        </div>
        <div id="season-label"></div>
        <div class="credit">Made with love, code, and not a single image file.</div>`;
      const ng = t.querySelector('#newg') as HTMLButtonElement;
      let armed = false;
      ng.onclick = () => {
        // In-page confirmation (browser confirm() dialogs are blocked in some embeds)
        if (hasSave() && !armed) { armed = true; ng.textContent = '⚠ Overwrite your save? Click again'; return; }
        create();
      };
      const c = t.querySelector('#cont') as HTMLElement | null;
      if (c) c.onclick = () => { t.remove(); onContinue(); };
    };
    const create = () => {
      t.className = 'creating';
      t.innerHTML = `<h1 style="font-size:44px">Create your character</h1>
        <div class="box cr-box">
          <div class="cr-fields">
            <div><label>Your name</label><input id="pname" maxlength="14" placeholder="Farmer" /></div>
            <div><label>Farm name</label><input id="fname" maxlength="16" placeholder="Sunny Acre" /></div>
            <div><label>Favourite thing</label><input id="fav" maxlength="20" placeholder="e.g. Cheese" /></div>
          </div>
          <div id="creator"></div>
          <div class="cr-actions"><button class="btn" id="back">◀ Back</button><button class="btn" id="start" style="font-size:20px">🚂 Board the train!</button></div>
        </div>`;
      const cr = mountCreator(t.querySelector('#creator') as HTMLElement, randomLook());
      (t.querySelector('#pname') as HTMLInputElement).focus();
      (t.querySelector('#back') as HTMLElement).onclick = menu;
      (t.querySelector('#start') as HTMLElement).onclick = () => {
        const v = (id: string) => (t.querySelector('#' + id) as HTMLInputElement).value.trim();
        const look = cr.get(), name = v('pname'), farm = v('fname'), fav = v('fav');
        t.remove(); onNew(name, farm, look, fav);
      };
    };
    menu();
  }

  /** The mirror in your house: change your look any time. */
  openWardrobe() {
    const g = this.g;
    const body = this.openPanel('wardrobe', '🪞 Mirror, mirror...');
    const holder = el('div'); body.appendChild(holder);
    const cr = mountCreator(holder, g.s.look);
    const row = el('div'); row.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:10px';
    const cancel = el('button', 'btn', 'Cancel') as HTMLButtonElement; cancel.onclick = () => this.closePanel();
    const ok = el('button', 'btn', '✨ Looking good!') as HTMLButtonElement;
    ok.onclick = () => { g.s.look = cr.get(); this.closePanel(); g.audio.sfx('heart'); this.toast('Looking sharp, ' + g.s.name + '!'); };
    row.append(cancel, ok); body.appendChild(row);
  }
}
