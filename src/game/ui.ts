import type { Game } from './game';
import { ITEMS, SEASONS, itemName } from '../data/items';
import { SHOPS, ANIMALS, BUILDS, TOOL_UPGRADES, Entry } from '../data/shops';
import { NPCS, NPC_BY_ID, CREATURES, CREATURE_HINTS } from '../data/npcs';
import { itemIconURL, portraitURL, exprFor, Expr } from '../render/art';
import { fmtTime, hearts, PLAYER_LOOKS, hasSave } from './state';
import { FESTIVALS, BIRTHDAYS, festivalOn } from '../data/calendar';
import { thrivingIn, CROPS, QUALITY_COL, QUALITY_NAME, FISH, LEGENDARY } from '../data/items';
import * as ST from './stories';
import * as AC from './access';
import { FARM_TYPES } from '../world/build';
import { SLOTS, slotSummary, loadSlot, deleteSlot, firstEmptySlot, saveToCode, codeToSave, writeSlot, SaveState } from './state';
import * as SZ from './seasonal';
import { mountCreator, randomLook } from './creator';
import * as GD from './guide';
import { familyOf } from '../data/npcs';
import type { Look } from '../render/art';
import { t, LANGS, setLang, getLang } from './i18n';
import * as ACHV from './achievements';
import * as AD2 from './adventure2';
import * as CO from './coop';
import * as CL from './cloud';
import * as TW from './town';
import * as PR from './present';
import * as PR2 from './present2';
import * as F4 from './farm4';
import * as TW3 from './town3';
import * as AD3 from './adventure3';
import * as TECH from './tech';
import { HELP } from '../i18n/content';
import { HELP2 } from '../i18n/content2';
import * as PR3 from './present3';
import * as F5 from './farm5';
import * as TW4 from './town4';
import * as TECH2 from './tech2';
import * as PR4 from './present4';
import * as AD5 from './adventure5';
import * as TW5 from './town5';
import * as TECH3 from './tech3';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HINT = 'WASD move · Space/Click use · E/Right-click interact · G gift · I bag · M map · C calendar · K craft · J journal · R friends · H help · P photo · Esc menu';
const absDayOf = (s: any) => (s.year - 1) * 112 + s.season * 28 + s.day;
const WEATHER_ICON: Record<string, string> = { sun: '☀️', rain: '🌧️', storm: '⛈️', snow: '❄️' };

export function el(tag: string, cls = '', html = ''): HTMLElement { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
export function esc(s: string) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

export interface Choice { label: string; fn?: () => void; disabled?: boolean; }
interface DialogOpts { face?: { look: Look; key: string }; portrait?: string; choices?: Choice[]; onClose?: () => void; hearts?: number; sub?: string; closeup?: boolean; }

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
    this.hint.textContent = t(HINT);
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
    this.hud.innerHTML = `<div class="row date"><span>${t(dow)} ${s.day}</span><span>${t(SEASONS[s.season])}, Y${s.year}</span></div>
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
        if (st.q) d.appendChild(el('span', 'qstar', PR3.qualityMark(st.q))).setAttribute('style', `color:${QUALITY_COL[st.q]}`);
        if (st.id === 'can') {
          // water gauge on the watering can
          const cap = 20 + (s.tools.can || 0) * 10, w = s.flags.water ?? cap;
          const gauge = el('span', 'gauge'); gauge.innerHTML = `<span style="width:${Math.max(0, (w / cap) * 100)}%;background:${w <= 3 ? '#e05a3a' : '#5ab0e0'}"></span>`;
          d.appendChild(gauge);
        }
      }
      d.onclick = () => { s.slot = i; this.renderHotbar(); };
      this.hotbar.appendChild(d);
    }
    const cur = s.inv[s.slot];
    const wl = cur?.id === 'can' ? ` (${s.flags.water ?? 20 + (s.tools.can || 0) * 10}/${20 + (s.tools.can || 0) * 10} water)` : '';
    this.itemName.textContent = cur ? (cur.q ? QUALITY_NAME[cur.q] + ' ' : '') + this.g.itemLabel(cur.id) + wl : '';
    this.itemName.style.opacity = '1';
    clearTimeout(this.nameTimer);
    this.nameTimer = window.setTimeout(() => (this.itemName.style.opacity = '0'), 1800);
  }

  // ---------- Dialog ----------
  pageExpr: Expr[] = []; face: { look: Look; key: string } | null = null;
  dialog(speaker: string, text: string | string[], opts: DialogOpts = {}) {
    this.speaker = speaker;
    const raw = (Array.isArray(text) ? text : [text]).map((x) => this.g.fill(t(x)));
    this.pageExpr = raw.map((t) => exprFor(t));
    this.pages = raw.map((t) => t.replace(/^\[(happy|sad|surprised|blush|angry|neutral)\]\s*/, ''));
    // speakers who are villagers get a portrait whose expression follows each line
    const npc = speaker ? NPCS.find((n) => n.name === speaker) : null;
    this.face = npc && (opts.portrait || opts.face) ? { look: npc.look, key: npc.id } : opts.face || null;
    this.page = 0; this.shown = 0; this.dopts = opts; this.focusIdx = 0;
    this.dialogEl.classList.remove('hidden');
    this.renderDialog();
    if (npc) this.g.emoteFor(npc.id, this.pageExpr[0]);
    if (npc && opts.closeup) PR2.showCloseup(this.g, npc.look, npc.id); else PR2.hideCloseup();
    if (npc && this.g.settings.speech) PR2.speakFirst(this.g, npc.id, this.pages[0]);
    PR2.announce(`${speaker ? speaker + ': ' : ''}${this.pages[0] || ''}`);
    PR4.festSpeak(this.g, speaker, this.pages[0] || '');
  }
  private renderDialog() {
    const o = this.dopts;
    const txt = this.pages[this.page] || '';
    const last = this.page === this.pages.length - 1;
    const full = this.shown >= txt.length;
    let h = '';
    const portrait = this.face ? portraitURL(this.face.look, this.face.key, this.pageExpr[this.page] || 'neutral') : o.portrait === '_' ? undefined : o.portrait;
    if (portrait) h += `<div class="portrait"><img src="${portrait}"><div class="who">${esc(this.speaker)}</div>${o.hearts !== undefined ? `<div class="hearts">${'♥'.repeat(o.hearts)}<span style="color:#c9b08a">${'♥'.repeat(Math.max(0, 10 - o.hearts))}</span></div>` : ''}${o.sub ? `<div style="font-size:11px;opacity:.7">${esc(t(o.sub))}</div>` : ''}</div>`;
    h += `<div style="flex:1">${!portrait && this.speaker ? `<div style="font-weight:bold;margin-bottom:4px">${esc(this.speaker)}</div>` : ''}<div class="text">${esc(txt.slice(0, Math.floor(this.shown)))}</div><div class="choices"></div></div>`;
    if (!(last && o.choices && full)) h += `<div class="more">${full ? t('▼ click / space') : ''}</div>`;
    this.dialogEl.innerHTML = h;
    PR3.mountPortrait(this.g);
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
    if (this.page < this.pages.length - 1) { this.page++; this.shown = 0; this.renderDialog(); PR4.festSpeak(this.g, this.speaker, this.pages[this.page] || ''); if (this.face) this.g.emoteFor(this.face.key, this.pageExpr[this.page]); return; }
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
        if (Math.floor(this.shown) !== before) {
          // villagers "speak" in little voice blips; everyone else gets the classic tick
          if (this.face && this.g.settings.voice !== false) { if (before % 2 === 0) this.g.audio.speak(this.face.key, txt[before] || '', !!this.face.look.kid); }
          else if (before % 3 === 0) this.g.audio.sfx('talk');
          this.renderDialog();
        }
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
  openPanel(kind: string, title: string) {
    this.panelKind = kind;
    this.panelEl.classList.remove('hidden');
    this.panelEl.innerHTML = `<h2><span>${esc(title)}</span><span class="close" role="button" tabindex="0" aria-label="Close">✕</span></h2><div class="tabs"></div><div class="body"></div>`;
    this.panelEl.setAttribute('role', 'dialog'); this.panelEl.setAttribute('aria-label', title.replace(/^[^\p{L}\p{N}]+/u, '').trim() || title);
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
    const NAMES: Record<string, string> = { store: 'Larkspur Provisions (seeds)', cafe: 'Kettle & Crumb (café)', forge: 'Ember Forge (tools)', clinic: 'Clinic', manor: "Mayor's Manor", museum: 'Museum', school: 'School', carpenter: 'Oakhart Builds', boatshop: 'Barnacle Bait & Boats', ranch: 'Meadowlark Ranch (animals)', house: 'Your cabin', coop: 'Coop', barn: 'Barn', home_ellis: "Ellis's house", home_wren: 'The Finch family', home_rowan: "Rowan's house", home_goldie: "Goldie's hut", home_hob: "Hob's cabin", lighthouse: 'Lighthouse', wizard: "Mortimer's Tower", greenhouse: 'Greenhouse' };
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
    // villagers out and about on this map (a gold "!" marks someone with a story or job for you)
    const targets = ST.storyTargets(g);
    for (const n of g.npcs) if (n.map === cur) {
      const nx = n.x / 16 * ts, ny = (n.y - 6) / 16 * ts;
      c.fillStyle = n.def.look.shirt; c.beginPath(); c.arc(nx, ny, Math.max(2, ts * 0.45), 0, Math.PI * 2); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1; c.stroke();
      if (targets.has(n.def.id)) { c.font = `bold ${ts + 6}px sans-serif`; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#3a2010'; c.strokeText('!', nx, ny - ts); c.fillStyle = '#ffd23a'; c.fillText('!', nx, ny - ts); }
    }
    // today's festival
    const fest = festivalOn(g.s.season, g.s.day);
    if (fest && fest.map === cur && fest.center) labels.push({ x: fest.center.x * ts, y: fest.center.y * ts - ts * 2, text: `${fest.icon} ${fest.name}` });
    // your pins
    for (const p of g.s.pins.filter((p) => p.map === cur)) {
      c.fillStyle = '#e83a8a'; c.beginPath(); c.arc(p.x * ts + ts / 2, p.y * ts + ts / 2, Math.max(3, ts * 0.6), 0, Math.PI * 2); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
      labels.push({ x: p.x * ts + ts / 2, y: p.y * ts - 4, text: `📍 ${p.label}` });
    }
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
    // zoom (wheel / buttons), pan (drag), pins (click to add, right-click a pin to remove)
    const wrap = el('div', 'mapwrap'); wrap.appendChild(cv); body.appendChild(wrap);
    const view = this.mapView[cur] || (this.mapView[cur] = { z: 1, x: 0, y: 0 });
    const apply = () => { cv.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.z})`; };
    apply();
    wrap.onwheel = (e) => { e.preventDefault(); view.z = Math.max(1, Math.min(4, view.z * (e.deltaY < 0 ? 1.2 : 1 / 1.2))); if (view.z === 1) { view.x = 0; view.y = 0; } apply(); };
    let drag: { x: number; y: number; moved: boolean } | null = null;
    wrap.onmousedown = (e) => { if (e.button === 0) drag = { x: e.clientX, y: e.clientY, moved: false }; };
    wrap.onmousemove = (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true; if (drag.moved) { view.x += dx; view.y += dy; drag.x = e.clientX; drag.y = e.clientY; apply(); } };
    const tileAt = (e: MouseEvent) => { const r = cv.getBoundingClientRect(); return { x: Math.floor(((e.clientX - r.left) / r.width) * m.w), y: Math.floor(((e.clientY - r.top) / r.height) * m.h) }; };
    wrap.onmouseup = (e) => {
      if (drag && !drag.moved && e.button === 0) {
        const t = tileAt(e);
        if (t.x >= 0 && t.y >= 0 && t.x < m.w && t.y < m.h) this.prompt('Name this pin', `Pin ${g.s.pins.length + 1}`, (label) => { g.s.pins.push({ map: cur, x: t.x, y: t.y, label: label || 'Pin' }); this.openMap(cur); });
      }
      drag = null;
    };
    wrap.oncontextmenu = (e) => { e.preventDefault(); const t = tileAt(e); const i = g.s.pins.findIndex((p) => p.map === cur && Math.abs(p.x - t.x) <= 1 && Math.abs(p.y - t.y) <= 1); if (i >= 0) { g.s.pins.splice(i, 1); this.openMap(cur); } };
    const zr = el('div'); zr.style.cssText = 'display:flex;gap:6px;justify-content:center;margin-top:6px';
    for (const [lab, f] of [['＋ Zoom in', 1.3], ['－ Zoom out', 1 / 1.3], ['⟲ Reset', 0]] as [string, number][]) { const b = el('button', 'btn', lab) as HTMLButtonElement; b.onclick = () => { if (!f) { view.z = 1; view.x = 0; view.y = 0; } else view.z = Math.max(1, Math.min(4, view.z * f)); apply(); }; zr.appendChild(b); }
    body.appendChild(zr);
    const here = g.npcs.filter((n) => n.map === cur).map((n) => `<span style="white-space:nowrap"><span class="mdot" style="background:${n.def.look.shirt}"></span>${esc(n.def.name)}${targets.has(n.def.id) ? ' ❗' : ''}</span>`).join(' ');
    body.appendChild(el('div', 'desc', `${here ? `<b>Villagers here now:</b> ${here}` : 'No villagers here right now.'}<br><small>Scroll to zoom, drag to pan. Click to drop a pin, right-click a pin to remove it. ❗ = has a story or job for you.</small>`));
  }
  mapView: Record<string, { z: number; x: number; y: number }> = {};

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
    const lr = el('div', 'shoprow'); lr.innerHTML = '<div class="nm">' + t('🌐 Language') + '<small>Español and Français cover menus, items, everyday villager lines, heart events, letters and help. Deutsch and 日本語 cover menus, items, introductions, gift reactions and help.</small></div>';
    const ls = document.createElement('select'); ls.className = 'btn'; ls.id = 'langsel';
    for (const [k, nm] of LANGS) { const o = document.createElement('option'); o.value = k; o.textContent = nm; if (getLang() === k) o.selected = true; ls.appendChild(o); }
    ls.onchange = () => { st.lang = ls.value; setLang(ls.value); g.applySettings(); this.hint.textContent = t(HINT); this.openSettings(); };
    lr.appendChild(ls); body.appendChild(lr);
    slider(t('🎵 Music volume'), st.music, 0, 1, 0.05, pct, (v) => (st.music = v));
    slider(t('🔊 Sound effects volume'), st.sfx, 0, 1, 0.05, pct, (v) => { st.sfx = v; g.audio.sfx('menu'); });
    slider(t('💬 Text speed'), st.text, 20, 200, 10, (v) => t(v >= 200 ? 'Instant' : v < 45 ? 'Slow' : v < 100 ? 'Normal' : 'Fast'), (v) => (st.text = v >= 200 ? 9999 : v));
    const toggle = (label: string, on: boolean, set: (v: boolean) => void, desc = '') => {
      const row = el('div', 'shoprow'); row.innerHTML = `<div class="nm">${label}${desc ? `<small>${desc}</small>` : ''}</div>`;
      const b = el('button', 'btn', on ? t('On') : t('Off')) as HTMLButtonElement;
      b.onclick = () => { on = !on; set(on); b.textContent = on ? t('On') : t('Off'); g.applySettings(); };
      row.appendChild(b); body.appendChild(row);
    };
    toggle(t('⌨️ Show controls hint (top-left)'), st.hint, (v) => (st.hint = v));
    toggle(t('🗣️ Voice blips'), st.voice !== false, (v) => (st.voice = v), 'Villagers babble in little voices while they talk.');
    body.appendChild(el('h3', '', t('♿ Accessibility')));
    slider(t('🔠 Interface size'), st.textScale || 1, 0.85, 1.5, 0.05, pct, (v) => (st.textScale = v));
    const vr = el('div', 'shoprow'); vr.innerHTML = '<div class="nm">' + t('🎨 Colour vision') + '<small>Shifts colours so they are easier to tell apart.</small></div>';
    const sel = document.createElement('select'); sel.className = 'btn';
    for (const [k, nm] of AC.VISION_MODES) { const o = document.createElement('option'); o.value = k; o.textContent = nm; if ((st.vision || 'none') === k) o.selected = true; sel.appendChild(o); }
    sel.onchange = () => { st.vision = sel.value; g.applySettings(); };
    vr.appendChild(sel); body.appendChild(vr);
    toggle(t('🌿 Relaxed mode'), !!st.relaxed, (v) => (st.relaxed = v), 'No energy drain, no fainting at 2am or in the mines. Just farming and friends.');
    toggle('🔤 ' + t('Readable font'), !!st.readable, (v) => (st.readable = v), 'A clearer font with wider letter and word spacing, easier for dyslexic readers.');
    toggle('🗣️ ' + t('Spoken first line'), !!st.speech, (v) => (st.speech = v), "Villagers say the first line of each conversation out loud (your device's speech voices, or a voice-pack mod).");
    const oh = el('div', 'shoprow'); oh.innerHTML = '<div class="nm">✋ ' + t('One-handed controls') + '<small>Mouse only: click a far tile to walk there, right-click to interact. Left hand: every action on keys around WASD (Q use, E interact, X bag, Z map...), hotbar on the wheel.</small></div>';
    const ohs = document.createElement('select'); ohs.className = 'btn'; ohs.setAttribute('aria-label', 'One-handed controls');
    for (const [k, nm] of [['off', 'Off'], ['mouse', 'Mouse only'], ['left', 'Left hand (keyboard)']]) { const o = document.createElement('option'); o.value = k; o.textContent = nm; if ((st.oneHand || 'off') === k) o.selected = true; ohs.appendChild(o); }
    ohs.onchange = () => { const v = ohs.value as any; if (v === 'left') st.keys = { ...PR2.LEFT_HAND }; else if (st.oneHand === 'left') st.keys = {}; st.oneHand = v; g.applySettings(); this.openSettings(); };
    oh.appendChild(ohs); body.appendChild(oh);
    toggle('🎙️ ' + t('Voiced festivals'), st.festVoice !== false, (v) => (st.festVoice = v), 'Crowd chatter at festivals, and the host\'s speeches read aloud (the dialogue box is the subtitle).');
    slider('🔎 ' + t('Dialogue text size'), st.dialogueScale || 1, 0.9, 1.8, 0.05, pct, (v) => (st.dialogueScale = v));
    { const lr2 = el('div', 'shoprow'); lr2.innerHTML = '<div class="nm">↕️ ' + t('Dialogue line spacing') + '<small>More space between lines can make reading easier.</small></div>'; const ls2 = document.createElement('select'); ls2.className = 'btn'; ls2.setAttribute('aria-label', 'Dialogue line spacing'); for (const [k, nm] of [['normal', 'Normal'], ['relaxed', 'Relaxed'], ['wide', 'Wide']]) { const o = document.createElement('option'); o.value = k; o.textContent = nm; if ((st.lineSpacing || 'normal') === k) o.selected = true; ls2.appendChild(o); } ls2.onchange = () => { st.lineSpacing = ls2.value; g.applySettings(); }; lr2.appendChild(ls2); body.appendChild(lr2); }
    toggle('📈 ' + t('Frame-time overlay'), !!st.perfOverlay, (v) => (st.perfOverlay = v), 'Shows how long each frame takes to draw (the budget is 8ms).');
    toggle('🙂 ' + t('Animated portraits'), st.animPortraits !== false, (v) => (st.animPortraits = v), 'Portraits blink and talk in every conversation. Turn off for less motion.');
    { const tb = el('button', 'btn', '🌍 ' + t('Translation editor')) as HTMLButtonElement; tb.onclick = () => TECH2.openTranslator(g); body.appendChild(tb); }
    toggle('⚡ ' + t('Performance mode'), !!st.perf, (v) => (st.perf = v), 'Renders at half resolution with fewer effects. For older phones and laptops.');
    body.appendChild(el('h3', '', '⌨️ Keys & 🎮 controller buttons'));
    body.appendChild(el('div', '', '<small>Click a key or button, then press the new one. Arrow keys always move.</small>'));
    const grid = el('div', 'bindgrid');
    for (const a of AC.ACTIONS) {
      const cur = st.keys?.[a.id] || a.key;
      const kb = el('button', 'btn', AC.keyLabel(cur)) as HTMLButtonElement;
      kb.onclick = () => { kb.textContent = 'Press a key…'; g.input.capture = (k) => { st.keys = { ...(st.keys || {}), [a.id]: k }; g.applySettings(); this.openSettings(); }; };
      grid.appendChild(el('div', '', esc(a.label))); grid.appendChild(kb);
      if (a.pad !== undefined) {
        const pb = el('button', 'btn', AC.padLabel(st.pad?.[a.id] ?? a.pad)) as HTMLButtonElement;
        pb.onclick = () => { pb.textContent = 'Press a button…'; g.input.padCapture = (bi) => { st.pad = { ...(st.pad || {}), [a.id]: bi }; g.applySettings(); this.openSettings(); }; };
        grid.appendChild(pb);
      } else grid.appendChild(el('div', '', ''));
    }
    body.appendChild(grid);
    const reset = el('button', 'btn', 'Reset all bindings') as HTMLButtonElement; reset.onclick = () => { st.keys = {}; st.pad = {}; g.applySettings(); this.openSettings(); };
    body.appendChild(reset);
    body.appendChild(el('h3', '', t('💾 Save')));
    const sv = el('div'); sv.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap';
    const b1 = el('button', 'btn', '📋 Copy save code') as HTMLButtonElement;
    b1.onclick = () => this.showSaveCode(saveToCode(g.s));
    const b2 = el('button', 'btn', '⬇ Export save file') as HTMLButtonElement;
    b2.onclick = () => this.downloadSave(g.s);
    sv.append(b1, b2); body.appendChild(sv);
    body.appendChild(el('div', '', '<small>Your game saves automatically when you sleep. A save code lets you move your farm to another device: copy it here, then paste it on the title screen there (Load game → Import).</small>'));
    // cloud sync
    body.appendChild(el('h3', '', t('☁️ Cloud save')));
    const cs = CL.cloud;
    const cr = el('div', 'note');
    cr.innerHTML = `<b>Linked save file</b>: ${cs.linked ? `<b>${esc(cs.name)}</b>${cs.needsPermission ? ' <span class="tag">click "Save there now" to reconnect</span>' : ''}${cs.lastSync ? ` · last saved ${cs.lastSync}` : ''}` : 'none'}<br><small>Pick a save file inside a folder your cloud drive syncs (OneDrive, Dropbox, Google Drive, iCloud Drive). The game writes to it every night, so your farm follows you to any computer.${CL.fileSupported() ? '' : " <b>This browser can't link files</b> (it needs Chrome or Edge on a computer)."}</small>`;
    const crow = el('div'); crow.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:6px';
    const lk = el('button', 'btn', cs.linked ? '🔗 Link a different file' : '🔗 Link a save file') as HTMLButtonElement; lk.disabled = !CL.fileSupported();
    lk.onclick = () => { CL.linkFile(g).then(() => this.openSettings()); };
    const now = el('button', 'btn', '⬆ Save there now') as HTMLButtonElement; now.disabled = !cs.linked && !cs.url;
    now.onclick = () => { CL.push(g.s, true).then(() => { this.toast(cs.needsPermission ? 'The browser needs permission to write the file.' : '☁️ Saved to the cloud.'); this.openSettings(); }); };
    crow.append(lk, now);
    if (cs.linked) { const ul = el('button', 'btn', 'Unlink') as HTMLButtonElement; ul.onclick = () => { CL.unlink().then(() => this.openSettings()); }; crow.appendChild(ul); }
    cr.appendChild(crow);
    const ur = el('div'); ur.style.cssText = 'margin-top:8px';
    ur.innerHTML = '<b>Sync URL</b> <small>(advanced: your own server, such as tools/sync-server.mjs. Leave blank to turn it off.)</small>';
    const uin = document.createElement('input'); uin.className = 'promptin'; uin.style.width = '100%'; uin.placeholder = 'http://my-computer:8787/save/my-farm'; uin.value = st.syncUrl || '';
    uin.onkeydown = (e) => e.stopPropagation();
    uin.onchange = () => { st.syncUrl = uin.value.trim(); cs.url = st.syncUrl; g.applySettings(); this.toast(st.syncUrl ? 'Sync URL saved. Your farm uploads there every time it saves.' : 'Sync URL cleared.'); };
    ur.appendChild(uin); cr.appendChild(ur);
    body.appendChild(cr);
    // daily backups
    body.appendChild(el('h3', '', '🗂️ Daily backups'));
    const bk = el('div', 'note', `<small>Every night the game keeps a copy of your farm for that day: the last ${CL.KEEP_DAYS} days, in this browser${cs.backupDir ? ` and in your folder <b>${esc(cs.backupDir)}</b>` : ''}. Link a folder your cloud drive syncs to keep them off this device too.</small><div id="bklist"><small>Loading…</small></div>`);
    const brow = el('div'); brow.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:6px';
    const ry = el('button', 'btn', '⏪ ' + t('Restore yesterday')) as HTMLButtonElement; ry.id = 'restoreyest';
    ry.onclick = async () => { const b = await CL.yesterday(g.s); if (!b) { this.toast('No backup from an earlier day yet.'); return; } this.dialog('', `Go back to ${b.label}? Today's progress since then will be lost.`, { choices: [{ label: 'Restore it', fn: () => { writeSlot(g.s.saveSlot || 1, { ...b.save, saveSlot: g.s.saveSlot || 1 }); location.reload(); } }, { label: 'Cancel' }] }); };
    const lf = el('button', 'btn', cs.backupDir ? '📁 Change backup folder' : '📁 Link a backup folder') as HTMLButtonElement; lf.disabled = !CL.dirSupported();
    lf.onclick = () => { CL.linkBackupFolder(g).then(() => this.openSettings()); };
    brow.append(ry, lf);
    if (cs.backupDir) { const ub = el('button', 'btn', 'Unlink folder') as HTMLButtonElement; ub.onclick = () => { CL.unlinkBackupFolder().then(() => this.openSettings()); }; brow.appendChild(ub); }
    bk.appendChild(brow); body.appendChild(bk);
    CL.listBackups(g.s.saveSlot || 1).then((list) => { const box = bk.querySelector('#bklist'); if (!box) return; const mine = list.filter((b) => b.name === g.s.name); box.innerHTML = mine.length ? mine.map((b) => `<div class="slotrow"><div class="nm">${esc(b.label)} <small>${new Date(b.when).toLocaleString()}</small></div><button class="btn" data-cmp="${esc(b.key)}">Compare with now</button><button class="btn" data-bk="${esc(b.key)}">Restore</button></div>`).join('') : '<small>No backups yet. The first one is made when you sleep.</small>'; box.querySelectorAll<HTMLButtonElement>('[data-cmp]').forEach((btn) => btn.onclick = () => { const b = mine.find((x) => x.key === btn.dataset.cmp)!; g.world.saveAll(); TECH2.openInspector(g, b.save, g.s, [b.label, 'Now']); }); box.querySelectorAll<HTMLButtonElement>('[data-bk]').forEach((btn) => btn.onclick = () => { const b = mine.find((x) => x.key === btn.dataset.bk)!; this.dialog('', `Restore ${b.label}?`, { choices: [{ label: 'Restore it', fn: () => { writeSlot(g.s.saveSlot || 1, { ...b.save, saveSlot: g.s.saveSlot || 1 }); location.reload(); } }, { label: 'Cancel' }] }); }); });
    if ((window as any).__installPrompt) { const ib = el('button', 'btn', '📲 Install Driftwood Hollow as an app') as HTMLButtonElement; ib.onclick = () => { (window as any).__installPrompt.prompt(); (window as any).__installPrompt = null; }; body.appendChild(ib); }
  }

  // ---------- Co-op ----------
  openCoop() {
    const g = this.g, c = g.coop;
    const body = this.openPanel('coop', '🤝 Co-op');
    body.appendChild(el('div', 'note', `Invite up to ${CO.MAX_GUESTS} friends to farm with you. You connect directly, browser to browser: send each friend an invite code (by message, email, anything) and they send back a reply code. Your farm, greenhouse, cellar and gold are shared, and so are the villagers, friendships and stories. Each of you keeps your own backpack. You (the host) end the day by going to bed.`));
    const showGuestForm = () => {
      const st = el('div', 'note', c?.status || 'Not connected.'); st.id = 'coopstatus'; body.appendChild(st);
      const inv = document.createElement('textarea'); inv.className = 'codebox'; inv.id = 'coopinvite'; inv.readOnly = true; inv.placeholder = 'Your invite code appears here'; inv.setAttribute('aria-label', 'Invite code');
      const rep2 = document.createElement('textarea'); rep2.className = 'codebox'; rep2.id = 'coopreply'; rep2.placeholder = "Paste your friend's reply code here"; rep2.setAttribute('aria-label', 'Reply code');
      rep2.onkeydown = (e) => e.stopPropagation();
      const hb = el('button', 'btn', c?.open ? '1. Invite another friend' : '1. Create invite code') as HTMLButtonElement; hb.id = 'coophost';
      hb.disabled = !!c?.open && CO.guestsConnected(g) >= CO.MAX_GUESTS;
      hb.onclick = async () => {
        hb.disabled = true; st.textContent = 'Preparing...';
        try { const code = await CO.host(g);
          g.coop!.onStatus = (s) => { st.textContent = s; if (/Connected/.test(s)) setTimeout(() => { if (this.panelKind === 'coop') this.openCoop(); }, 400); };
          inv.value = code; inv.select(); navigator.clipboard?.writeText(code).catch(() => {}); st.textContent = g.coop!.status;
          qrBox.innerHTML = '<small>Or scan this with a phone camera to open the game and join straight away:</small>';
          try { qrBox.appendChild(TECH2.qrCanvas(TECH2.joinLink(code))); } catch { qrBox.innerHTML = '<small>(This code is too long for a QR code; send it as text.)</small>'; }
        } catch { st.textContent = 'Your farm is full (4 farmers).'; }
      };
      const qrBox = el('div'); qrBox.id = 'coopqr';
      const sc = el('button', 'btn', '📷 Scan their reply code') as HTMLButtonElement; sc.disabled = !TECH2.canScan(); sc.title = TECH2.canScan() ? '' : 'Camera scanning needs a browser with QR support (Chrome on Android, ChromeOS, macOS).';
      sc.onclick = () => { void TECH2.scanQR((code) => { if (code) { rep2.value = code; cb.click(); } }, qrBox); };
      const cb = el('button', 'btn', '2. Connect') as HTMLButtonElement; cb.id = 'coopconnect';
      cb.onclick = () => { if (!rep2.value.trim()) { this.toast('Paste the reply code first.'); return; } CO.acceptReply(g, rep2.value).catch(() => this.toast("That reply code didn't work. Try again.")); };
      body.append(hb, inv, qrBox, rep2, sc, cb);
    };
    const roomBox = () => {
      const st = g.settings;
      const box = el('div', 'note', '<b>Join by room name</b> <small>Optional. If you run the sync server (tools/sync-server.mjs), friends can join with four words instead of codes. Enter its address here (and on their Join screen).</small>');
      const inp = document.createElement('input'); inp.className = 'promptin'; inp.style.width = '100%'; inp.placeholder = 'http://my-computer:8787'; inp.value = st.roomServer || ''; inp.setAttribute('aria-label', 'Room server'); inp.onkeydown = (e) => e.stopPropagation(); inp.onchange = () => { st.roomServer = inp.value.trim(); g.applySettings(); };
      const out = el('div', '', ''); out.id = 'roomstatus';
      const b = el('button', 'btn', '🏷️ Host with a room name') as HTMLButtonElement; b.id = 'roomhost';
      b.onclick = async () => { b.disabled = true; const name = await TECH3.hostRoom(g, (s) => (out.textContent = s)); if (name) { out.innerHTML = `Room: <b style="font-size:20px">${esc(name)}</b><br><small>Your friend types these four words on their Join screen.</small>`; if (g.coop) g.coop.onStatus = (s) => { if (/Connected/.test(s)) setTimeout(() => { if (this.panelKind === 'coop') this.openCoop(); }, 400); }; } else b.disabled = false; };
      box.append(inp, b, out); body.appendChild(box);
    };
    const relay = () => {
      const st = g.settings;
      const box = el('div', 'note', `<b>Relay (TURN) server</b> <small>Optional. Some strict networks (offices, schools, some mobile data) block direct connections. If you have a TURN server (your own coturn, or a hosted one), enter it here on every player's device and the connection is carried through it.</small>`);
      const mk = (ph: string, key: 'turnUrl' | 'turnUser' | 'turnPass', type = 'text') => { const i = document.createElement('input'); i.className = 'promptin'; i.type = type; i.placeholder = ph; i.value = (st as any)[key] || ''; i.style.width = '100%'; i.setAttribute('aria-label', ph); i.onkeydown = (e) => e.stopPropagation(); i.onchange = () => { (st as any)[key] = i.value.trim(); g.applySettings(); }; box.appendChild(i); };
      mk('turn:relay.example.com:3478 (comma-separate several)', 'turnUrl'); mk('Username', 'turnUser'); mk('Password', 'turnPass', 'password');
      const only = el('button', 'btn', st.turnOnly ? 'Always use the relay: On' : 'Always use the relay: Off') as HTMLButtonElement;
      only.onclick = () => { st.turnOnly = !st.turnOnly; g.applySettings(); only.textContent = st.turnOnly ? 'Always use the relay: On' : 'Always use the relay: Off'; };
      box.appendChild(only); body.appendChild(box);
    };
    if (c?.open) {
      body.appendChild(el('div', 'note', `✅ Connected with <b>${c.peers.map((p) => esc(p.name)).join(', ') || 'your friend'}</b> (you are the ${c.role}).`));
      const msg = document.createElement('input'); msg.className = 'promptin'; msg.placeholder = 'Say something...';
      msg.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter' && msg.value.trim()) { CO.say(g, msg.value.trim()); this.toast('💬 Sent.'); msg.value = ''; } };
      body.appendChild(msg);
      const lv = el('button', 'btn', 'End co-op session') as HTMLButtonElement; lv.onclick = () => { const guest = c.role === 'guest'; CO.close(g); this.closePanel(); if (guest) location.reload(); };
      body.appendChild(lv);
      if (c.role === 'host') { showGuestForm(); roomBox(); }
      relay();
      return;
    }
    if (CO.isGuest(g)) return;
    showGuestForm();
    roomBox();
    relay();
  }


  showSaveCode(code: string) {
    const body = this.openPanel('code', '📋 Save code');
    const ta = document.createElement('textarea'); ta.value = code; ta.className = 'codebox'; ta.readOnly = true; ta.id = 'savecode';
    body.appendChild(ta);
    const b = el('button', 'btn', 'Copy to clipboard') as HTMLButtonElement;
    b.onclick = () => { navigator.clipboard?.writeText(code).then(() => this.toast('Save code copied!')).catch(() => { ta.select(); this.toast('Select all and copy (Ctrl+C).'); }); };
    body.appendChild(b);
    body.appendChild(el('div', '', `<small>${(code.length / 1024).toFixed(0)} KB of text. Paste it on another device's title screen under Load game → Import.</small>`));
    setTimeout(() => ta.select(), 30);
  }
  downloadSave(s: SaveState) {
    try {
      const blob = new Blob([JSON.stringify(s)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `driftwood-hollow-${s.name.replace(/\W+/g, '_')}-Y${s.year}.json`; a.click();
      this.toast('Save file downloaded.');
    } catch { this.toast("Downloads aren't available here. Use the save code instead."); }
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
        if (st.q) d.appendChild(el('span', 'qstar', PR3.qualityMark(st.q))).setAttribute('style', `color:${QUALITY_COL[st.q]}`);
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
        row.innerHTML = `<img class="icon" src="${itemIconURL(st.id)}"><div class="nm">${st.q ? `<span style="color:${QUALITY_COL[st.q]}">${PR3.qualityMark(st.q)}</span> ${QUALITY_NAME[st.q]} ` : ''}${esc(it.name)} ×${st.n}<small>${esc(it.cat)}</small></div><div class="pr">${this.g.sellPrice(st.id, st.q)}g ea</div>`;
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
        if (e.id === 'sub') return s.flags.kingdomCrown ? { name: 'Submarine', desc: s.flags.sub ? 'Yours! It waits at the trench gate in the underwater kingdom.' : 'Explore the deep trench below the underwater kingdom: deep-sea fish, vents and pressure.', price: e.price, icon: 'anchor', disabled: !!s.flags.sub || s.gold < e.price, btn: s.flags.sub ? 'Owned' : 'Buy' } : null;
        if (e.id === 'sanctuary') return { name: 'Build: Monster Sanctuary', desc: s.flags.sanctuary ? 'Built! It is on Mount Hollow.' : 'A fenced sanctuary on Mount Hollow. Monsters you calm move in (up to 3 of each kind) and help on your farm every morning.', price: e.price, icon: 'wood', disabled: !!s.flags.sanctuary || s.gold < e.price, btn: s.flags.sanctuary ? 'Built' : 'Build' };
        if (e.id === 'backpack') return { name: 'Big Backpack', desc: 'Upgrade to 36 inventory slots.', price: e.price, icon: 'fiber', disabled: s.gold < e.price };
        if (e.id === 'farmhand') return s.flags.farmhand
          ? { name: 'Gus the Farmhand (hired)', desc: 'Gus waters your crops and pulls weeds every morning. You pay him 300g each Monday. Interact again to let him go.', price: 0, icon: 'can', btn: 'Let go' }
          : { name: 'Hire Gus the Farmhand', desc: 'Gus waters every crop on your farm and in your greenhouse each morning, and pulls a few weeds. 300g now, then 300g every Monday.', price: e.price, icon: 'can', disabled: s.gold < e.price, btn: 'Hire' };
        if (e.id === 'beekit') {
          const hh = hearts(s.rel.farley?.pts || 0);
          if (s.flags.beekeeping) return { name: 'Beekeeping Kit', desc: 'You own it. Bertram at Oakhart Builds can now build you Bee Houses.', price: 0, icon: 'beehive', disabled: true, btn: 'Owned' };
          return { name: 'Beekeeping Kit', desc: hh < 3 ? `Farley only trusts friends with his bees. (Needs 3 hearts with Farley, you have ${hh}.)` : "Smoker, veil, a starter colony and Farley's notes. Then Bertram can build Bee Houses from your wood and sap.", price: e.price, icon: 'beehive', disabled: hh < 3 || s.gold < e.price };
        }
        return null;
      }
      case 'make': {
        if (e.needFlag && !s.flags[e.needFlag]) return null;
        const mats = e.mats.map(([id, n]) => `${n} ${itemName(id)} (${this.g.count(id)})`).join(', ');
        const ok = s.gold >= e.gold && e.mats.every(([id, n]) => this.g.count(id) >= n);
        return { name: `Build: ${ITEMS[e.id].name}`, desc: `${ITEMS[e.id].desc} Bertram needs: ${mats}.`, price: e.gold, icon: e.id, disabled: !ok, btn: 'Build' };
      }
    }
    return null;
  }

  // ---------- Storage chests ----------
  openStorage(o: any) {
    const g = this.g, s = g.s, items: any[] = o.data.items;
    const body = this.openPanel('storage', '📦 Storage Chest');
    const mk = (arr: any[], n: number, onClick: (i: number) => void) => {
      const grid = el('div', 'grid');
      for (let i = 0; i < n; i++) {
        const st = arr[i]; const d = el('div', 'slot');
        if (st) {
          const img = document.createElement('img'); img.className = 'icon'; img.src = itemIconURL(st.id); d.appendChild(img);
          if (st.n > 1) d.appendChild(el('span', 'n', String(st.n)));
          if (st.q) d.appendChild(el('span', 'qstar', PR3.qualityMark(st.q))).setAttribute('style', `color:${QUALITY_COL[st.q]}`);
          d.title = `${st.q ? QUALITY_NAME[st.q] + ' ' : ''}${ITEMS[st.id]?.name}`;
        }
        d.onclick = () => onClick(i); grid.appendChild(d);
      }
      return grid;
    };
    const put = (from: any[], i: number, to: any[], cap: number) => {
      const st = from[i]; if (!st || ITEMS[st.id]?.cat === 'tool' && to === items) return;
      const same = to.findIndex((x, k) => k < cap && x && x.id === st.id && (x.q || 0) === (st.q || 0));
      if (same >= 0) to[same].n += st.n; else { const free = to.findIndex((x, k) => k < cap && !x); if (free < 0) return this.toast('No room.'); to[free] = st; }
      from[i] = null; g.audio.sfx('menu'); this.openStorage(o);
    };
    body.appendChild(el('div', '', '<small>Click an item in the chest to take it. Click an item in your backpack to store it.</small>'));
    body.appendChild(mk(items, 24, (i) => put(items, i, s.inv, s.invSize)));
    body.appendChild(el('div', '', '<b>Your backpack</b>'));
    body.appendChild(mk(s.inv, s.invSize, (i) => put(s.inv, i, items, 24)));
    const row = el('div'); row.style.cssText = 'display:flex;gap:8px;margin-top:10px;flex-wrap:wrap';
    const dep = el('button', 'btn', '⬇ Deposit everything that matches') as HTMLButtonElement;
    dep.onclick = () => {
      for (let i = 12; i < s.invSize; i++) { const st = s.inv[i]; if (st && items.some((x) => x && x.id === st.id && (x.q || 0) === (st.q || 0))) put(s.inv, i, items, 24); }
      this.openStorage(o);
    };
    const col = el('button', 'btn', '🎨 Change colour') as HTMLButtonElement; col.onclick = () => { o.data.color = ((o.data.color || 0) + 1) % 6; this.openStorage(o); };
    row.append(dep, col); body.appendChild(row);
  }

  // ---------- Text input (replaces browser prompt(), which embeds block) ----------
  prompt(title: string, def: string, cb: (v: string) => void) {
    const body = this.openPanel('prompt', title);
    const inp = document.createElement('input'); inp.value = def; inp.maxLength = 16; inp.className = 'promptin'; inp.id = 'promptin';
    const ok = el('button', 'btn', 'OK') as HTMLButtonElement;
    const done = () => { const v = inp.value.trim(); this.closePanel(); cb(v); };
    ok.onclick = done; inp.onkeydown = (e) => { if (e.key === 'Enter') done(); e.stopPropagation(); };
    const row = el('div'); row.style.cssText = 'display:flex;gap:8px'; row.append(inp, ok); body.appendChild(row);
    setTimeout(() => { inp.focus(); inp.select(); }, 30);
  }

  // ---------- Fish encyclopedia ----------
  openFishDex() {
    const s = this.g.s;
    const body = this.openPanel('fishdex', '📘 Fish Encyclopedia');
    const caught = FISH.filter((f) => s.fishCaught[f.id]).length;
    body.appendChild(el('div', '', `<small>${caught}/${FISH.length} species caught. Silhouettes show fish you haven't caught yet.</small>`));
    const grid = el('div', 'dex');
    const tm = (t: number) => `${Math.floor(t / 60) % 12 || 12}${t >= 720 && t < 1440 ? 'pm' : 'am'}`;
    for (const f of FISH) {
      const got = s.fishCaught[f.id];
      const legend = LEGENDARY[f.id];
      const card = el('div', 'dexcard' + (got ? '' : ' unk') + (legend ? ' legend' : ''));
      const where = f.where.map((w) => ({ ocean: 'the sea', river: 'rivers', lake: 'the mountain lake', pond: 'ponds', mine: 'mine pools', island: 'island waters' } as any)[w] || w).join(', ');
      card.innerHTML = `<img class="icon" src="${itemIconURL(f.id)}" style="${got ? '' : 'filter:brightness(0);opacity:.5'}"><div><b>${got ? esc(ITEMS[f.id].name) : '???'}</b>${legend ? ' <span class="tag">Legendary</span>' : ''}<br><small>${legend ? `Only on ${legend === 'valentine' ? "Valentine's Day" : legend === 'midsummer' ? 'Midsummer night' : legend === 'harvest' ? 'Harvest Fair day' : 'Christmas Day'}, in ${where}` : `${where} · ${f.seasons.length === 4 ? 'all year' : f.seasons.map((x) => SEASONS[x]).join('/')} · ${tm(f.from)}–${tm(f.to)}${f.rain ? ' · rain' : ''}`}</small>${got ? `<br><small>Caught ${got}×</small>` : ''}</div>`;
      grid.appendChild(card);
    }
    body.appendChild(grid);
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
        <div class="heart">${'♥'.repeat(hh)}<span class="heart off" aria-hidden="true">${'♡'.repeat(10 - hh)}</span><span class="sr">${hh} of 10 hearts</span></div>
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
    const fd = el('button', 'btn', '📘 Fish encyclopedia') as HTMLButtonElement; fd.onclick = () => this.openFishDex(); body.appendChild(fd);
    body.appendChild(el('h3', '', 'Stories & Big Jobs'));
    let anyStory = false;
    for (const st of ST.STORIES) {
      const ss = s.stories[st.id]; if (!ss) continue; anyStory = true;
      if (ss.step >= st.steps.length) add(`✅ <b>${esc(st.title)}</b> <small>complete</small>`);
      else {
        const step = st.steps[ss.step];
        const wait = step.wait ? Math.max(0, step.wait - (absDayOf(s) - ss.day)) : 0;
        add(`${st.kind === 'quest' ? '📋' : '📖'} <b>${esc(st.title)}</b> (step ${ss.step + 1}/${st.steps.length})<br>${esc(step.goal)}${wait ? ` <small>(in ${wait} day${wait > 1 ? 's' : ''})</small>` : ''}${step.need ? `<br><small>Need: ${step.need.map(([id, n]) => `${n} ${esc(ST.needName(id) || id)}`).join(', ')}${step.minQ ? ' (gold quality+)' : ''}</small>` : ''}`);
      }
    }
    if (!anyStory) add('<small>Befriend villagers and check the notice board in town. Stories begin when people trust you. Look for the ❗ above their heads.</small>');
    body.appendChild(el('h3', '', 'Quests'));
    const q = s.quest;
    if (q && !q.done) add(`📋 <b>Help Wanted:</b> ${esc(NPC_BY_ID[q.npc].name)} needs ${q.qty} ${esc(itemName(q.item))} (you have ${this.g.count(q.item)}). Reward: ${q.reward}g. <small>Deliver at the town notice board.</small>`);
    else add('📋 No open requests. Check the town notice board each morning.');
    if (s.flags.underpantsQuest && !s.flags.underpantsReturned) add(`🩲 <b>A Delicate Matter:</b> Find Mayor Bramble's lucky underpants somewhere in the mines. ${s.flags.underpantsFound ? 'Found! Return them to the Mayor (discreetly).' : 'He was vague about the floor. Suspiciously vague. Try the shallow floors.'}`);
    if (s.flags.lanternQuest && !s.flags.lanternReturned) add(`🏮 <b>Hob's Lantern:</b> "Under the lone stone by the lake, on the sunrise side." ${s.flags.lanternFound ? 'Found! Return it to Hob.' : ''}`);
    if (s.flags.greebRead && !s.flags.greebDone) add(`🎩 <b>The Founder's Riddle:</b> "Bring me that which is a fruit, yet sits in a salad." — Statue of Founder Greeb`);
    if (s.flags.grottoHint && !s.flags.opened_grotto) add('💧 <b>Behind the Falls:</b> The rock beside the forest waterfall looks oddly smooth...');
    body.appendChild(el('h3', '', 'Around Town'));
    for (const p of TW.PROJECTS) {
      const d = s.town.done[p.id];
      add(`${p.icon} <b>${esc(p.name)}</b>: ${d === undefined ? 'needs donations at the Town Projects board in the square' : TW.projectDone(s, p.id) ? 'built ✓' : 'under construction'}`);
    }
    if (TW.campaignOn(s)) add(`🗳️ <b>Election!</b> ${s.flags.voted === s.year ? 'You have voted.' : 'Vote at the ballot box in the square before Autumn 21.'}`);
    if (s.flags.mayor) add(`🎩 Current mayor: <b>${esc(NPC_BY_ID[s.flags.mayor].name)}</b>`);
    if (s.treasure) add(`🗺️ <b>Treasure map:</b> ${esc(s.treasure.hint)}`);
    if (s.event) add(esc(AD2.eventNote(s) || ''));
    if (s.flags.serpentFriend) add(`🐉 <b>${esc(s.flags.serpentName || 'Your sea serpent')}</b> follows your boat and brings you treasures.`);
    else if (s.flags.serpentFed) add(`🐉 The sea serpent has eaten ${s.flags.serpentFed}/3 of your fish. Feed it again on another day.`);
    if (s.mail.length) add(`✉️ ${s.mail.length} letter${s.mail.length > 1 ? 's' : ''} waiting in your mailbox.`);
    const cb = el('button', 'btn', '✨ Creature journal') as HTMLButtonElement; cb.onclick = () => AD2.openCreatureJournal(this.g);
    const ab = el('button', 'btn', '🏆 Achievements') as HTMLButtonElement; ab.onclick = () => ACHV.openAchievements(this.g);
    body.append(cb, ab);
    body.appendChild(el('h3', '', 'Secret Creatures'));
    for (const [id, c] of Object.entries(CREATURES)) {
      if (s.creatures[id]) add(`✨ <b>${c.name}</b> — befriended! <small>${c.perk}</small>`);
      else if (s.flags['hint_' + id]) add(`❓ <b>???</b> — <small>Wren says: "${esc(CREATURE_HINTS[id])}"</small>`);
      else add('❓ <b>???</b> — <small>Maybe someone in town knows something. Someone small and enthusiastic.</small>');
    }
  }

  openHelp() {
    const body = this.openPanel('help', t('How to play (H)').replace(/ \(H\)$/, ''));
    const lang = getLang();
    const help = lang === 'es' || lang === 'fr' ? HELP[lang] : lang === 'de' || lang === 'ja' ? HELP2[lang] : null;
    if (help) { body.innerHTML = help.map((h) => `<div class="note">${h}</div>`).join(''); return; }
    body.innerHTML = `
      <div class="note"><b>New on the farm</b><br>Cold frames and shade cloth protect crops from frost snaps and heatwaves. Leave a ripe crop for three nights and it goes to seed (sometimes an heirloom). Dig irrigation ditches with the Channel Spade. Tap trees for syrup, and grow mushrooms in a Mushroom Cave off the cellar. Pair animals that adore you for babies with traits, and enter the County Fair (Summer 20). Your farm's reputation (Menu) brings tourists and better prices.</div>
      <div class="note"><b>Newest of all</b><br>Bees pollinate crops near their hives. A weather station forecasts three days ahead. Share heirloom seeds as codes (Menu). Grow leafy crops in tanks in the Mushroom Cave, feed a worm bin, and put up tour signposts for guests. Propose laws at the council podium, finish Briar's cooperative, throw birthday parties, help with homework, write to a pen pal and open trade with the merfolk. Take a submarine into the trench, surf the lava on Cinder Isle, fly kites and fish off clouds, shop at the new-moon night market, and give calmed monsters a sanctuary. A jukebox, a radio and a scrapbook (Menu) round things off.</div>
      <div class="note"><b>New in town and beyond</b><br>Your choices change villagers' lives (Menu → Town life). Briar, the rival farmer across the river, competes at fairs. Help Clem with the lunch rush (11am–2pm), read the Hollow Herald every Monday, fund a guest house, and let grown-up children take over parts of the farm. Ride your serpent to the underwater kingdom, fly a balloon to the sky islands, guide boats home from the lighthouse at night, dig fossils on the mountain, calm monsters (Menu → Monster codex) and draw constellations through a telescope. Rewatch heart events at the cinema.</div>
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
      <div class="note"><b>Water</b><br>The watering can holds 20 uses (more when upgraded). Watch the blue gauge on its slot. Refill it at fresh water: your farm pond, rivers and lakes. Salt water at the beach won't do.</div>
      <div class="note"><b>Quality</b><br>Crops can come out Silver ★, Gold ★ or Iridium ★. Compost, watering every day without missing one, and planting in a crop's thriving season all raise the odds. Better quality sells for more and pleases villagers more. Happy animals give better produce.</div>
      <div class="note"><b>Growing your farm</b><br>Restore Dunmore's greenhouse (Bertram) to grow anything, any season. Plant fruit trees (Pippa) and give them room. Craft machines (K): jars, kegs, cheese presses, looms and mayonnaise machines turn produce into artisan goods, and storage chests keep things tidy. Beekeeping comes later: buy a kit from Farley once you are friends, and Bertram builds the bee houses.</div>
      <div class="note"><b>People</b><br>A ❗ over someone's head means they have a story for you. Big multi-step jobs appear on the notice board. Villagers gossip about what you get up to, and sometimes you'll stumble into little scenes around town.</div>
      <div class="note"><b>Adventure</b><br>The mines go deep: Frozen Caves (15+), Lava Caverns (30+), Crystal Grottoes (45+) and the Stone King on floor 50. Repair the mine carts to travel fast. Out at sea, the island chain remembers you, and four map fragments lead to Skull Rock. On Midsummer night a hidden island appears. Fog rolls in some days, so follow the lighthouse home. Catch butterflies and fireflies with a bug net, and visit the owl in the forest at night for riddles.</div>
      <div class="note"><b>Soil, pests & hybrids</b><br>Your farm has sandy, clay and loam patches (the soil tint shows which). Root crops love sand, cabbages and grains love clay, and berries and flowers love loam. Garden Lime from Pippa turns soil into loam. Pests (aphids in dry weather, slugs after rain) stop crops growing: pick them off by interacting, or craft a Ladybird Hotel or Toad Pond. Grow certain crops side by side and they may cross-pollinate into a new hybrid seed.</div>
      <div class="note"><b>Orchards, cellars & automation</b><br>Trellises help regrowing crops. Use a different sapling on a grown fruit tree to graft it, so it fruits in two seasons. Bertram can dig a cellar where casks age wine, ale, juice, jam and cheese up to iridium quality. A hopper between a chest and machines refills and empties them overnight. Hire Gus at Oakhart Builds (300g a week) to water every morning.</div>
      <div class="note"><b>Town life</b><br>Donate to Town Projects in the square to rebuild the pier, open a library or restore the bandstand. Run your own market stall on Saturdays and haggle with customers. Friends visit your farm at weekends and notice your decorations. Letters arrive in your mailbox (a red flag means post). Every autumn there's a mayoral election: vote at the ballot box.</div>
      <div class="note"><b>More adventure</b><br>Below the Stone King lies the Sunken City (floors 51-60): read each tablet and step on the symbol plates in the right order. Feed the sea serpent three fish on three days and it becomes your friend. Treasure maps (from fishing, the serpent and Fennick) lead to buried chests. Watch for aurora nights and heatwaves. Pets have adventures. Each secret creature can evolve: see the Creature Journal.</div>
      <div class="note"><b>Photo mode, co-op & more</b><br>Press P for photo mode: hide the interface, look around with WASD, pick a filter and save a picture. Co-op (Menu) lets a friend join your farm by swapping codes. In Settings you can change the language, link a cloud save file, and install the game as an app.</div>
      <div class="note"><b>Museum</b><br>Dig up wriggling spots with your hoe to find artifacts, and collect minerals in the mines. Donate them at the museum in town (east of the square) for rewards.</div>
      <div class="note"><b>Farming</b><br>Clear debris (axe for trees and stumps, pickaxe for rocks, scythe for weeds). Till soil with the hoe, plant seeds, and water every day. Rain waters for you. Harvest with E or the scythe. Put produce in the shipping bin by your house. It sells overnight.</div>
      <div class="note"><b>The right tool for the job</b><br>Big stumps need a Copper axe. Iron ore needs a Copper pickaxe, and gold and gems need Iron. Milk cows and goats with the Milk Pail. Shear sheep with Shears. Rowan at the Ember Forge upgrades tools with 5 ore and some coin.</div>
      <div class="note"><b>Days</b><br>Each day runs 6am–2am. Sleep in your bed to save and start a new day. Stay up past 2am and you'll pass out (and Dr. Juniper will bill you).</div>
      <div class="note"><b>Friends & romance</b><br>Talk to villagers every day and give gifts (2 per week). At 8 hearts with a single villager, give a Moonpetal Bouquet to start dating. At 10 hearts, a Tidebound Locket to propose (you'll need a bigger house).</div>
      <div class="note"><b>Adventure</b><br>Mine the mountain for ore and treasure (a lift every 5 floors). Buy a boat from Captain Silas to sail to new random islands every day. Buy diving gear to explore beneath the bubbles. Watch the night sky for shooting stars! And keep an eye out for secret creatures. Wren knows things.</div>`;
  }

  openMenu() {
    this.dialog('', t('Paused'), {
      choices: [
        { label: t('Resume') },
        { label: t('Backpack (I)'), fn: () => this.openInventory() },
        { label: t('Town map (M)'), fn: () => this.openMap() },
        { label: t('Calendar (C)'), fn: () => this.openCalendar() },
        { label: t('Crafting (K)'), fn: () => this.openCrafting() },
        { label: t('Journal (J)'), fn: () => this.openJournal() },
        { label: t('Fish encyclopedia'), fn: () => this.openFishDex() },
        { label: t('Creature journal'), fn: () => AD2.openCreatureJournal(this.g) },
        { label: t('Achievements'), fn: () => ACHV.openAchievements(this.g) },
        { label: t('Relationships (R)'), fn: () => this.openRelationships() },
        { label: '⭐ ' + t('Farm reputation'), fn: () => F4.openRep(this.g) },
        { label: '🏘️ ' + t('Town life'), fn: () => TW3.openTownLife(this.g) },
        { label: '📰 ' + t('Newspaper'), fn: () => TW3.openHerald(this.g) },
        { label: '📖 ' + t('Monster codex'), fn: () => AD3.openCodex(this.g) },
        { label: '🏨 ' + t('Guest house reviews'), fn: () => TW3.openReviews(this.g) },
        { label: '📔 ' + t('Scrapbook'), fn: () => void PR3.openScrapbook(this.g) },
        { label: '🌱 ' + t('Heirloom seed exchange'), fn: () => F5.openExchange(this.g) },
        { label: '🏛️ ' + t('Town council'), fn: () => TW4.openCouncil(this.g) },
        { label: '🧭 ' + t('Expedition log'), fn: () => AD5.openExpedition(this.g) },
        { label: '📖 ' + t("Dunmore's diary"), fn: () => TW5.openDiary(this.g) },
        { label: '🎞️ ' + t('Co-op replays'), fn: () => void TECH3.openReplays(this.g) },
        { label: t('Photo mode (P)'), fn: () => PR.togglePhoto(this.g) },
        { label: t('Co-op (play with a friend)'), fn: () => this.openCoop() },
        { label: t('How to play (H)'), fn: () => this.openHelp() },
        { label: t('Settings'), fn: () => this.openSettings() },
        { label: this.g.audio.muted ? t('Unmute sound') : t('Mute sound'), fn: () => this.g.audio.setMuted(!this.g.audio.muted) },
        { label: t('Quit to title (progress saves when you sleep)'), fn: () => { CO.close(this.g); location.reload(); } },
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
    this.summaryEl.innerHTML = `<h2 style="margin:0 0 8px">${esc(title)}</h2>${lines.map((l) => `<div>${l}</div>`).join('')}<div style="margin-top:10px;font-weight:bold;font-size:20px;color:#9a6a10">${total ? `${t('Earned')}: ${total.toLocaleString()}g` : ''}</div><div style="margin-top:12px"><button class="btn">${t('Continue ▶')}</button></div>`;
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
  showTitle(onNew: (name: string, farm: string, look: Look, fav: string, farmType: string, slot: number) => void, onContinue: (s?: SaveState) => void) {
    const t2 = el('div'); t2.id = 'title';
    this.root.appendChild(t2);
    let newSlot = 1, farmType = 'standard';
    const menu = () => {
      const logo = (word: string, off: number) => [...word].map((ch, i) => `<span style="animation-delay:${((i + off) * 0.09).toFixed(2)}s, ${(0.3 + (i + off) * 0.05).toFixed(2)}s">${ch}</span>`).join('');
      t2.className = 'menu';
      t2.innerHTML = `<h1 class="logo"><span class="word">${logo('Driftwood', 0)}</span> <span class="word">${logo('Hollow', 10)}</span></h1>
        <div class="sub">${t('A new life, one train ride away.')}</div>
        <div class="box menu-box">
          ${hasSave() ? `<button class="btn big" id="cont">${t('▶ Continue')}</button><button class="btn big" id="load">${t('📂 Load game')}</button>` : ''}
          <button class="btn big" id="newg">${t('🚂 New Game')}</button>
          <div style="display:flex;gap:6px"><button class="btn" id="join" style="flex:1;text-align:center">${t("🤝 Join a friend's farm")}</button><button class="btn" id="cloudload" style="flex:1;text-align:center">${t('☁️ Load from cloud')}</button></div>
          <div style="display:flex;gap:6px"><button class="btn" id="mods" style="flex:1;text-align:center">${t('🧩 Mods')}${AC.installedMods().length ? ` (${AC.installedMods().length})` : ''}</button><select class="btn" id="tlang" aria-label="Language" style="flex:1">${LANGS.map(([k, n]) => `<option value="${k}"${getLang() === k ? ' selected' : ''}>🌐 ${n}</option>`).join('')}</select></div>
          <small style="opacity:.7;text-align:center">${t('Best with sound on 🔊 · click anywhere to start the music')}</small>
        </div>
        <div id="season-label"></div>
        <div class="credit">${t('Made with love, code, and not a single image file.')}</div>`;
      (t2.querySelector('#join') as HTMLElement).onclick = joinScreen;
      (t2.querySelector('#cloudload') as HTMLElement).onclick = cloudLoad;
      (t2.querySelector('#tlang') as HTMLSelectElement).onchange = (e) => { const v = (e.target as HTMLSelectElement).value; this.g.settings.lang = v; setLang(v); this.g.applySettings(); this.hint.textContent = t(HINT); menu(); };

      (t2.querySelector('#newg') as HTMLElement).onclick = () => slots(true);
      (t2.querySelector('#mods') as HTMLElement).onclick = mods;
      const c = t2.querySelector('#cont') as HTMLElement | null;
      if (c) c.onclick = () => { t2.remove(); onContinue(); };
      const l = t2.querySelector('#load') as HTMLElement | null;
      if (l) l.onclick = () => slots(false);
    };
    /** Save slot picker. forNew: choose a slot for a new game; otherwise load / manage saves. */
    const slots = (forNew: boolean) => {
      t2.className = 'creating';
      const rows = Array.from({ length: SLOTS }, (_, i) => i + 1).map((n) => {
        const sm = slotSummary(n);
        return `<div class="slotrow">${sm ? `<img src="${portraitURL(sm.look, 'slot' + n)}"><div class="nm"><b>${esc(sm.name)}</b> · ${esc(sm.farm)}<br><small>${SEASONS[sm.season]} ${sm.day}, Year ${sm.year} · ${sm.gold.toLocaleString()}g</small></div>` : `<div class="nm"><i>Empty slot ${n}</i></div>`}
          <div class="slotbtns">${forNew ? `<button class="btn" data-a="new" data-n="${n}">${sm ? 'Overwrite' : 'Start here'}</button>` : sm ? `<button class="btn" data-a="load" data-n="${n}">Load</button><button class="btn" data-a="code" data-n="${n}">📋 Code</button><button class="btn" data-a="file" data-n="${n}">⬇ File</button><button class="btn" data-a="del" data-n="${n}">🗑</button>` : ''}</div></div>`;
      }).join('');
      t2.innerHTML = `<h1 style="font-size:40px">${forNew ? 'Choose a save slot' : 'Load game'}</h1><div class="box cr-box">${rows}
        ${forNew ? '' : `<div class="note"><b>Import a save</b> (from another device or a backup)<br><textarea id="imp" class="codebox" placeholder="Paste a save code here"></textarea>
          <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="impcode">Import code</button><label class="btn">Import file<input type="file" id="impfile" accept=".json" hidden></label></div></div>`}
        <div class="cr-actions"><button class="btn" id="back">◀ Back</button></div></div>`;
      (t2.querySelector('#back') as HTMLElement).onclick = menu;
      t2.querySelectorAll<HTMLButtonElement>('[data-a]').forEach((b) => b.onclick = () => {
        const n = +b.dataset.n!, a = b.dataset.a!;
        if (a === 'new') { if (slotSummary(n) && b.textContent !== 'Click again to confirm') { b.textContent = 'Click again to confirm'; return; } newSlot = n; create(); }
        if (a === 'load') { const s = loadSlot(n); if (s) { t2.remove(); onContinue(s); } }
        if (a === 'del') { if (b.textContent !== 'Sure?') { b.textContent = 'Sure?'; return; } deleteSlot(n); slots(false); }
        if (a === 'code') { const s = loadSlot(n); if (s) { const ta = t2.querySelector('#imp') as HTMLTextAreaElement; ta.value = saveToCode(s); ta.select(); navigator.clipboard?.writeText(ta.value).catch(() => {}); this.toast('Save code copied (and shown below).'); } }
        if (a === 'file') { const s = loadSlot(n); if (s) this.downloadSave(s); }
      });
      const importSave = (s: SaveState | null) => {
        if (!s) { this.toast("That doesn't look like a Driftwood Hollow save."); return; }
        const n = firstEmptySlot() || 3; writeSlot(n, s); this.toast(`Imported ${s.name}'s farm into slot ${n}.`); slots(false);
      };
      const ic = t2.querySelector('#impcode') as HTMLElement | null; if (ic) ic.onclick = () => importSave(codeToSave((t2.querySelector('#imp') as HTMLTextAreaElement).value));
      const ifl = t2.querySelector('#impfile') as HTMLInputElement | null;
      if (ifl) ifl.onchange = () => { const f = ifl.files?.[0]; if (!f) return; f.text().then((txt) => importSave(codeToSave(txt))); };
    };
    const mods = () => {
      t2.className = 'creating';
      const list = AC.installedMods();
      t2.innerHTML = `<h1 style="font-size:40px">🧩 Mods</h1><div class="box cr-box">
        <div class="note">Mods are JSON files that add crops, items, fish, villagers, dialogue, quests, heart events and translations. See the README for the format. Changes apply the next time the game loads.</div>
        <h3>Installed</h3>
        ${list.length ? list.map((m: any, i: number) => `<div class="slotrow"><div class="nm"><b>${esc(m.name || 'Untitled mod')}</b><br><small>${[m.crops?.length && `${m.crops.length} crops`, m.items?.length && `${m.items.length} items`, m.fish?.length && `${m.fish.length} fish`, m.villagers?.length && `${m.villagers.length} villagers`].filter(Boolean).join(' · ') || 'dialogue'}</small></div><button class="btn" data-del="${i}">Remove</button></div>`).join('') : '<p><i>No mods installed.</i></p>'}
        ${this.g.modLog.length ? `<small>${this.g.modLog.map(esc).join('<br>')}</small>` : ''}
        <div style="display:flex;gap:8px;margin-top:8px"><label class="btn">➕ Install mod file<input type="file" id="modfile" accept=".json" hidden></label><button class="btn" id="modedit">✏️ Make a mod</button><button class="btn" id="reload">🔄 Reload to apply</button></div>
        <h3>Browse mods</h3>
        <div id="modcat">${AC.bundledMods().map(({ file, mod }) => `<div class="slotrow"><div class="nm"><b>${esc(mod.name || file)}</b><br><small>${esc(mod.description || '')}</small></div><button class="btn" data-inst="${esc(file)}">${list.some((m: any) => m.name === mod.name) ? 'Installed ✓' : 'Install'}</button></div>`).join('')}</div>
        <div class="note"><b>Community catalogue</b> <small>Any web address that lists mods as { "mods": [{ "name", "description", "url" }] }.</small><br>
          <input id="caturl" class="promptin" style="width:70%" placeholder="https://example.com/driftwood-mods.json" value="${esc(this.g.settings.modCatalog || '')}"> <button class="btn" id="catload">Browse</button><div id="catlist"></div></div>
        <div class="cr-actions"><button class="btn" id="back">◀ Back</button></div></div>`;
      (t2.querySelector('#back') as HTMLElement).onclick = menu;
      (t2.querySelector('#reload') as HTMLElement).onclick = () => location.reload();
      (t2.querySelector('#modedit') as HTMLElement).onclick = () => TECH.modEditor(t2, mods);
      TECH3.enhanceGallery(t2.querySelector('#modcat'), AC.bundledMods());
      t2.querySelectorAll<HTMLButtonElement>('[data-del]').forEach((b) => b.onclick = () => { const l2 = AC.installedMods(); l2.splice(+b.dataset.del!, 1); AC.saveMods(l2); mods(); });
      t2.querySelectorAll<HTMLButtonElement>('[data-inst]').forEach((b) => b.onclick = () => { const m = AC.bundledMods().find((x) => x.file === b.dataset.inst); if (m) { AC.installMod(m.mod); this.toast(`Installed "${m.mod.name}". Reload to apply.`); mods(); } });
      const ci = t2.querySelector('#caturl') as HTMLInputElement; ci.onkeydown = (e) => e.stopPropagation();
      (t2.querySelector('#catload') as HTMLElement).onclick = async () => {
        const box = t2.querySelector('#catlist') as HTMLElement; const url = ci.value.trim(); if (!url) return;
        this.g.settings.modCatalog = url; this.g.applySettings(); box.textContent = 'Loading...';
        try {
          const cat = await AC.remoteCatalog(url);
          box.innerHTML = cat.map((m, i) => `<div class="slotrow"><div class="nm"><b>${esc(m.name)}</b><br><small>${esc(m.description || '')}</small></div><button class="btn" data-r="${i}">Install</button></div>`).join('') || '<i>No mods listed.</i>';
          box.querySelectorAll<HTMLButtonElement>('[data-r]').forEach((b) => b.onclick = async () => { try { const mod = await (await fetch(cat[+b.dataset.r!].url)).json(); AC.installMod(mod); this.toast(`Installed "${mod.name}". Reload to apply.`); mods(); } catch { this.toast("Couldn't download that mod."); } });
        } catch { box.textContent = "Couldn't load that catalogue."; }
      };
      const mf = t2.querySelector('#modfile') as HTMLInputElement;
      mf.onchange = () => { const f = mf.files?.[0]; if (!f) return; f.text().then((txt) => { try { const mod = JSON.parse(txt); const l2 = AC.installedMods(); l2.push(mod); AC.saveMods(l2); this.toast(`Installed "${mod.name || f.name}". Reload to apply.`); mods(); } catch { this.toast("That file isn't valid JSON."); } }); };
    };
    /** Join a friend's farm: paste their invite, send back the reply. */
    const joinScreen = () => {
      t2.className = 'creating';
      let look = randomLook();
      t2.innerHTML = `<h1 style="font-size:40px">🤝 Join a friend's farm</h1><div class="box cr-box">
        <div class="note">Your friend opens <b>Menu → Co-op</b> on their farm and sends you an invite code. Paste it below, then send them the reply code. You'll arrive on their farm with your own backpack.</div>
        <div class="cr-fields"><div><label>Your name</label><input id="jname" maxlength="14" placeholder="Friend"></div></div>
        <div id="jcreator"></div>
        <textarea id="jinvite" class="codebox" placeholder="Paste the invite code here"></textarea>
        <details><summary><small>Strict network? Relay (TURN) server, optional</small></summary><input id="jturn" class="promptin" style="width:100%" placeholder="turn:relay.example.com:3478" value="${esc(this.g.settings.turnUrl || '')}"><input id="jtuser" class="promptin" placeholder="Username" value="${esc(this.g.settings.turnUser || '')}"><input id="jtpass" class="promptin" type="password" placeholder="Password" value="${esc(this.g.settings.turnPass || '')}"></details>
        <button class="btn" id="jgo">Create reply code</button>
        <details><summary><small>Joining by room name? (four words from your friend)</small></summary><input id="jroom" class="promptin" style="width:100%" placeholder="e.g. goose-turnip-kettle-moss"><input id="jroomsrv" class="promptin" style="width:100%" placeholder="Room server, e.g. http://their-computer:8787" value="${esc(this.g.settings.roomServer || '')}"><button class="btn" id="jroomgo">Join the room</button></details>
        <label><input type="checkbox" id="jspec"> 👀 Just watch (spectator: follow the host's camera and chat, without farming)</label>
        <textarea id="jreply" class="codebox" readonly placeholder="Your reply code appears here"></textarea>
        <div id="jqr"></div>
        <div id="jstatus" class="note">Not connected.</div>
        <div class="cr-actions"><button class="btn" id="back">◀ Back</button></div></div>`;
      const cr = mountCreator(t2.querySelector('#jcreator') as HTMLElement, look);
      (t2.querySelector('#back') as HTMLElement).onclick = () => { CO.close(this.g); menu(); };
      for (const id of ['#jname', '#jinvite', '#jturn', '#jtuser', '#jtpass', '#jroom', '#jroomsrv']) (t2.querySelector(id) as HTMLElement).onkeydown = (e) => e.stopPropagation();
      (t2.querySelector('#jroomgo') as HTMLElement).onclick = async () => {
        const st = t2.querySelector('#jstatus') as HTMLElement, v = (id: string) => (t2.querySelector(id) as HTMLInputElement).value.trim();
        CO.setGuestIdentity(v('#jname') || 'Friend', cr.get()); this.g.settings.roomServer = v('#jroomsrv'); this.g.applySettings();
        st.textContent = 'Looking for the room...';
        const ok = await TECH3.joinRoom(this.g, v('#jroomsrv'), v('#jroom'), (t2.querySelector('#jspec') as HTMLInputElement).checked).catch(() => false);
        st.textContent = ok ? 'Found it! Joining...' : "Couldn't find that room. Check the words and the server address.";
        if (ok && this.g.coop) this.g.coop.onStatus = (s) => (st.textContent = s);
      };
      (t2.querySelector('#jgo') as HTMLElement).onclick = async () => {
        const inv = (t2.querySelector('#jinvite') as HTMLTextAreaElement).value.trim(); if (!inv) return this.toast('Paste the invite code first.');
        CO.setGuestIdentity((t2.querySelector('#jname') as HTMLInputElement).value.trim() || 'Friend', cr.get());
        const tv = (id: string) => (t2.querySelector(id) as HTMLInputElement).value.trim();
        Object.assign(this.g.settings, { turnUrl: tv('#jturn'), turnUser: tv('#jtuser'), turnPass: tv('#jtpass') }); this.g.applySettings();
        const st = t2.querySelector('#jstatus') as HTMLElement;
        try {
          const code = await CO.join(this.g, inv, (t2.querySelector('#jspec') as HTMLInputElement).checked);
          this.g.coop!.onStatus = (s) => (st.textContent = s);
          const out = t2.querySelector('#jreply') as HTMLTextAreaElement; out.value = code; out.select(); navigator.clipboard?.writeText(code).catch(() => {});
          const jq = t2.querySelector('#jqr') as HTMLElement; jq.innerHTML = '<small>The host can scan this reply with their camera:</small>'; try { jq.appendChild(TECH2.qrCanvas(code, 3)); } catch { jq.innerHTML = ''; }
          st.textContent = this.g.coop!.status;
        } catch { st.textContent = "That invite code didn't work. Ask your friend for a fresh one."; }
      };
    };
    /** Load the farm saved in your linked cloud file or sync URL. */
    const cloudLoad = async () => {
      const s = await CL.pull();
      if (!s) { this.toast(CL.fileSupported() ? 'No cloud save linked yet. In game: Settings → Cloud save.' : 'No cloud save found. Set one up in game under Settings → Cloud save.'); return; }
      const n = s.saveSlot && s.saveSlot <= SLOTS ? s.saveSlot : firstEmptySlot() || 1;
      writeSlot(n, s); this.toast(`☁️ Loaded ${s.name}'s farm from the cloud.`);
      t2.remove(); onContinue(loadSlot(n) || s);
    };
    const create = () => {
      t2.className = 'creating';
      t2.innerHTML = `<h1 style="font-size:44px">Create your character</h1>
        <div class="box cr-box">
          <div class="cr-fields">
            <div><label>Your name</label><input id="pname" maxlength="14" placeholder="Farmer" /></div>
            <div><label>Farm name</label><input id="fname" maxlength="16" placeholder="Sunny Acre" /></div>
            <div><label>Favourite thing</label><input id="fav" maxlength="20" placeholder="e.g. Cheese" /></div>
          </div>
          <div class="farmtypes">${Object.entries(FARM_TYPES).map(([k, f]) => `<button class="btn ftype${k === farmType ? ' active' : ''}" data-ft="${k}"><b>${esc(f.name)}</b><small>${esc(f.desc)}</small></button>`).join('')}</div>
          <div id="creator"></div>
          <div class="cr-actions"><button class="btn" id="back">◀ Back</button><button class="btn" id="start" style="font-size:20px">🚂 Board the train!</button></div>
        </div>`;
      const cr = mountCreator(t2.querySelector('#creator') as HTMLElement, randomLook());
      (t2.querySelector('#pname') as HTMLInputElement).focus();
      t2.querySelectorAll<HTMLButtonElement>('.ftype').forEach((b) => b.onclick = () => { farmType = b.dataset.ft!; t2.querySelectorAll('.ftype').forEach((x) => x.classList.toggle('active', x === b)); });
      (t2.querySelector('#back') as HTMLElement).onclick = menu;
      (t2.querySelector('#start') as HTMLElement).onclick = () => {
        const v = (id: string) => (t2.querySelector('#' + id) as HTMLInputElement).value.trim();
        const look = cr.get(), name = v('pname'), farm = v('fname'), fav = v('fav');
        t2.remove(); onNew(name, farm, look, fav, farmType, newSlot);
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
