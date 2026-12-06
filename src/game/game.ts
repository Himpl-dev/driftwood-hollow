import { Input } from '../core/input';
import { RNG, strHash } from '../core/rng';
import { Audio } from '../audio/audio';
import { Renderer, TS } from '../render/renderer';
import { itemIcon, portraitURL, creaturePortraitURL } from '../render/art';
import { World } from '../world/world';
import { GameMap, DV, Obj } from '../world/map';
import { T, FISHABLE, TILLABLE, SOLID } from '../world/tiles';
import { ITEMS, CROPS, FISH, SEASONS, GIFT_UNIVERSAL_LOVE, GIFT_UNIVERSAL_HATE, MUSEUM_IDS, itemName } from '../data/items';
import { NPCS, NPC_BY_ID, CREATURES, CREATURE_HINTS } from '../data/npcs';
import { SHOPS, ANIMALS, BUILDS, TOOL_UPGRADES, Entry } from '../data/shops';
import { UI } from './ui';
import { Npc, AnimalEnt, PetEnt, CreatureEnt, Enemy, Particle, Floater, Streak, ENEMY_STATS, findPath } from './entities';
import { SaveState, newState, saveGame, loadGame, absDay, hearts, PLAYER_LOOKS, Stack, migrate } from './state';
import { BIRTHDAY_LINES } from '../data/npcs';
import * as SZ from './seasonal';
import * as GD from './guide';
import * as FP from './farmplus';
import * as ST from './stories';
import * as AD from './adventure';
import * as AC from './access';
import { LEGENDARY, QUALITY_MULT, QUALITY_NAME } from '../data/items';
import { BOSS_FLOOR } from '../world/procgen';
import { DOORS } from '../world/build';
import type { Expr } from '../render/art';
import * as F3 from './farm3';
import * as TW from './town';
import * as AD2 from './adventure2';
import * as PR from './present';
import * as ACHV from './achievements';
import * as CO from './coop';
import * as CL from './cloud';
import { setLang } from './i18n';
import * as F4 from './farm4';
import * as TW3 from './town3';
import * as AD3 from './adventure3';
import * as PR2 from './present2';
import * as TECH from './tech';
import * as F5 from './farm5';
import * as TW4 from './town4';
import * as AD4 from './adventure4';
import * as PR3 from './present3';
import * as TECH2 from './tech2';
import * as F6 from './farm6';
import * as TW5 from './town5';
import * as AD5 from './adventure5';
import * as PR4 from './present4';
import * as TECH3 from './tech3';
// calmed monsters may move to the sanctuary; the merfolk queen can open trade once you hold her crown
AD3.calmHooks.push(AD4.adopt);
AD3.throneHooks.push((g) => TW4.tradeTalk(g, 'queen'));

export interface Settings {
  music: number; sfx: number; text: number; hint: boolean;
  vision?: string; textScale?: number; relaxed?: boolean;
  keys?: Record<string, string>; pad?: Record<string, number>;
  voice?: boolean; lang?: string; syncUrl?: string; modCatalog?: string;
  speech?: boolean; readable?: boolean; oneHand?: 'off' | 'mouse' | 'left'; perf?: boolean;
  turnUrl?: string; turnUser?: string; turnPass?: string; turnOnly?: boolean;
  animPortraits?: boolean;
  festVoice?: boolean; dialogueScale?: number; lineSpacing?: string; perfOverlay?: boolean; roomServer?: string;
}
const SETTINGS_KEY = 'driftwood_hollow_settings';

const ANIMAL_NAMES = ['Henrietta', 'Nugget', 'Puddle', 'Buttercup', 'Clover', 'Moolinda', 'Waffles', 'Pancake', 'Biscuit', 'Pickles', 'Dumpling', 'Fluffernutter', 'Sir Honksworth', 'Duchess', 'Turnip', 'Beans', 'Marshmallow', 'Gerald', 'Princess Mud', 'Sprout'];
const HOTKEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='];
const RUNE_ORDER = ['sun', 'rain', 'leaf', 'moon', 'star'];
const QUEST_ITEMS = [['wood', 10, 30], ['stone', 10, 30], ['fiber', 10, 20], ['copper', 2, 5], ['coal', 1, 3], ['sardine', 1, 2], ['carp', 1, 2], ['egg', 1, 3], ['clam', 1, 3], ['mushroom', 1, 3]] as const;
const SEASON_QUEST = [['turnip', 'potato', 'strawberry'], ['tomato', 'corn', 'blueberry'], ['pumpkin', 'eggplant', 'cranberry'], ['snowpea', 'frostroot']];

interface Fishing { phase: 'wait' | 'bite' | 'reel'; t: number; bx: number; by: number; fish: string; diff: number; fishY: number; fishV: number; fishT: number; target: number; barY: number; barV: number; barH: number; prog: number; }

export class Game {
  s!: SaveState; world!: World; map!: GameMap;
  input: Input; ui: UI; audio = new Audio(); ren: Renderer;
  player = { x: 0, y: 0, dir: 0, frame: 0, anim: 0, moving: false, toolT: 0, toolDur: 0.28, toolKind: '', invuln: 0, boatAng: 0, vx: 0, vy: 0, tile: '' };
  npcs: Npc[] = []; animals: AnimalEnt[] = []; pet: PetEnt | null = null; creatures: CreatureEnt[] = []; enemies: Enemy[] = [];
  particles: Particle[] = []; floaters: Floater[] = []; streaks: Streak[] = [];
  time = 0; shake = 0; flash = 0; target: { x: number; y: number } | null = null; showTarget = true; hidePlayer = false;
  fishing: Fishing | null = null; train: { x: number; v: number } | null = null; cutscene: { t: number; stage: number } | null = null;
  playing = false; transitioning = false; oxygen = 0; mouseMode = false; hudT = 0; minuteAcc = 0;
  diveReturn: { map: string; x: number; y: number } | null = null; oceanReturn: { x: number; y: number } | null = null;
  divedToday = new Set<string>(); islandsToday = new Set<string>();
  mini: { kind: 'egg' | 'derby'; t: number; count: number } | null = null;
  marker: { map: string; x: number; y: number } | null = null;
  markerT = 0;
  tutEvent(id: string) { GD.tutEvent(this, id); }
  fireworksT = 0;
  settings: Settings = { music: 0.8, sfx: 0.8, text: 60, hint: true, vision: 'none', textScale: 1, relaxed: false, keys: {}, pad: {} };
  critters: AD.Critter[] = [];
  critterT = 0;
  /** Scripted walk (tours): the player follows `path` tile by tile, then `done` runs. */
  autoWalk: { path: { x: number; y: number }[]; done: () => void; t: number } | null = null;
  modLog: string[] = [];
  serpent: AD2.Serpent | null = null;
  /** Scripted cutscene in progress (camera pans, group walks). */
  scene: PR.Scene | null = null;
  /** Skips the dialogue scene that is playing, if any. */
  sceneSkip: (() => void) | null = null;
  /** Where the camera looks instead of the player (cutscenes, photo mode). */
  camFocus: { x: number; y: number } | null = null;
  photo: { f: number; x: number; y: number } | null = null;
  coop: CO.Coop | null = null;
  tourists: TW3.Tourist[] = [];
  addGossip(key: string) { ST.addGossip(this, key); }
  rideCart(o: Obj) { AD.rideCart(this, o); }
  /** Show an emote bubble over a villager that matches their expression. */
  emoteFor(id: string, expr: Expr) {
    const n = this.npcs.find((x) => x.def.id === id); if (!n) return;
    const map: Record<string, string> = { happy: 'happy', blush: 'heart', surprised: 'exclaim', sad: 'sweat', angry: 'anger' };
    if (map[expr]) n.emote = { type: map[expr], t: 2.2 };
  }

  constructor(cv: HTMLCanvasElement) {
    this.input = new Input(cv);
    this.ren = new Renderer(cv);
    try { Object.assign(this.settings, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch {}
    setLang(this.settings.lang || 'en');
    this.ui = new UI(this);
    void CL.initCloud(this);
    this.modLog = AC.applyMods();
    AC.applyBindings(this); AC.applyVision(this); AC.setupTouch(this);
    this.input.onPadConnect = () => { if (this.playing) this.ui.toast('🎮 Controller connected! A interact · X use · B back · Y bag · LB/RB hotbar'); };
  }

  applySettings(save = true) {
    this.audio.setVolumes(this.settings.music, this.settings.sfx);
    this.ui.hint.classList.toggle('hidden', !this.settings.hint || !this.playing);
    AC.applyBindings(this); AC.applyVision(this);
    PR2.applyAccess(this); TECH.applyPerf(this); PR4.applyDialogueText(this);
    if (save) try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings)); } catch {}
  }

  // ======================= BOOT =======================
  boot() {
    const startAudio = () => { this.audio.start(); this.audio.setArea('title', false, false); window.removeEventListener('pointerdown', startAudio); window.removeEventListener('keydown', startAudio); };
    window.addEventListener('pointerdown', startAudio); window.addEventListener('keydown', startAudio);
    this.ui.showTitle(
      (name, farm, look, fav, farmType, slot) => { const s = newState(name, farm, look, farmType, slot); if (fav) s.flags.fav = fav; this.fadeInto(s); },
      (s) => { const save = s || loadGame(); if (save) this.fadeInto(save); },
    );
    TECH2.autoJoin();
  }

  fadeInto(s: SaveState) {
    this.ui.fade(true);
    setTimeout(() => { this.startGame(s); this.ui.fade(false); }, 450);
  }

  startGame(s: SaveState) {
    this.audio.start();
    this.s = migrate(s);
    s.children.forEach((c, i) => ST.registerChild(c, i));
    TW.applyMayorTitles(s);
    this.world = new World(s);
    this.world.init();
    this.npcs = NPCS.map((d) => new Npc(d));
    for (const n of this.npcs) { const key = this.scheduleTarget(n); const sp = this.world.spot(key); if (sp) n.place(sp.map, sp.x, sp.y); else n.map = 'away'; n.targetKey = key; }
    this.enterMap(s.map, s.x, s.y, s.dir as any);
    this.playing = true;
    this.ui.setPlayVisible(true);
    this.ui.renderHotbar(); this.ui.updateHUD();
    this.applySettings(false);
    this.ui.tutorial();
    ACHV.checkAchievements(this);
    if (s.flags.intro) this.startIntro();
    else if (s.flags.genIntro) { s.flags.genIntro = false; this.ui.toast(`🌱 A new generation! ${s.farm} is yours now, ${s.name}. Check the mailbox.`); }
    else { this.ui.toast(`Welcome back, ${s.name}!`); for (const n of SZ.morningNotes(this)) this.ui.toast(n.replace(/<[^>]+>/g, '')); }
  }

  startIntro() {
    this.cutscene = { t: 0, stage: 0 };
    this.train = { x: -360, v: 260 };
    this.hidePlayer = true;
    const mayor = this.npc('bramble');
    mayor.place('station', 20, 6); mayor.freeze = 9999; mayor.dir = 1;
  }

  updateCutscene(dt: number) {
    const cs = this.cutscene!; cs.t += dt;
    const tr = this.train!;
    if (cs.stage === 0) { tr.v = Math.max(18, tr.v - dt * 85); tr.x += tr.v * dt; if (tr.x >= 150) { cs.stage = 1; cs.t = 0; this.hidePlayer = false; this.audio.sfx('door'); this.spawnParticles(this.player.x, this.player.y - 10, '#ffffff', 10); } }
    else if (cs.stage === 1) { if (cs.t > 1) { cs.stage = 2; cs.t = 0; tr.v = 10; } }
    else if (cs.stage === 2) { tr.v += dt * 120; tr.x += tr.v * dt; if (tr.x > this.map.w * TS + 40) { this.train = null; cs.stage = 3; this.introDialog(); } }
  }

  introDialog() {
    const m = NPC_BY_ID.bramble;
    this.s.rel.bramble.met = true;
    this.player.dir = 2;
    this.ui.dialog(m.name, [
      `${m.intro}`,
      "You must be {player}, old Dunmore's grandchild! He left you his farm, you know. It's just west of town. It's a little... overgrown. Like my eyebrows.",
      ...(this.s.flags.fav ? [`Dunmore always said you were fond of ${this.s.flags.fav}. A person of taste! I myself am fond of ${this.s.flags.fav}. I've never tried it. But I'm fond of it already.`] : []),
      "Oh, and one thing: if you see a goose, do NOT make eye contact. Town policy.",
      "Now then! Shall I walk you over to the farm and show you around? It's a short stroll. I'll point out the important bits, and the unimportant bits too, at no extra charge.",
    ], {
      portrait: portraitURL(m.look, m.id), hearts: 0,
      choices: [
        { label: 'Yes please, show me the farm!', fn: () => { this.finishIntro(); GD.startTour(this); } },
        { label: "I'll find my own way (skip the tour)", fn: () => {
          this.finishIntro();
          GD.giveSeeds(this); this.s.flags.hasMap = true;
          this.ui.dialog(m.name, "Independent! I like it. Follow the path SOUTH into town, then WEST to your farm. Here's a town map (press M) and 15 turnip seeds from the council. Dunmore's tools are in a toolbox inside your cabin. Welcome to Driftwood Hollow!", { portrait: portraitURL(m.look, m.id) });
          this.ui.toast('Head SOUTH into town, then WEST to your farm.');
        } },
      ],
    });
  }

  finishIntro() {
    this.cutscene = null; this.s.flags.intro = false; this.npc('bramble').freeze = 0;
    this.ui.toast('Press H any time for controls.');
  }

  // ======================= HELPERS =======================
  npc(id: string) { return this.npcs.find((n) => n.def.id === id)!; }
  fill(t: string) { return t.replace(/\{player\}/g, this.s?.name || 'Farmer').replace(/\{farm\}/g, this.s?.farm || 'your farm'); }
  itemLabel(id: string) {
    const it = ITEMS[id]; if (!it) return id;
    if (it.tool && ['hoe', 'can', 'axe', 'pick', 'rod', 'sword'].includes(it.tool)) { const l = this.s.tools[it.tool] || 0; return l ? `${['', 'Copper', 'Iron', 'Gold', 'Obsidian'][l]} ${it.name.replace('Rusty ', '')}` : it.name; }
    return it.name;
  }
  iconCanvas(id: string) { return itemIcon(id); }
  canHoldUp(id: string) { const c = ITEMS[id]?.cat; return c && c !== 'tool' && c !== 'seed'; }
  count(id: string) { let n = 0; for (const st of this.s.inv) if (st?.id === id) n += st.n; return n; }
  has(id: string, n = 1) { return this.count(id) >= n; }
  held(): Stack | null { return this.s.inv[this.s.slot]; }
  buildLevel(what: string): number { return (this.s as any)[`${what}Lvl`]; }
  sellPrice(id: string, q = 0) { const it = ITEMS[id]; let p = it?.sell || 0; if (it?.cat === 'crop' && this.s.creatures.starfinch) p = p * (this.s.flags.evo_starfinch ? 1.4 : 1.25); return Math.round(p * QUALITY_MULT[q || 0] * F4.repMult(this.s, id)); }
  toolPerk(tool: string, lvl: number) {
    const m: Record<string, string> = { hoe: `Tills ${[1, 2, 3, 5, 7][lvl]} tiles at once.`, can: `Holds ${FP.canCapacity(lvl)} uses, waters ${[1, 2, 3, 5, 7][lvl]} tiles per use.`, axe: `Chops faster.${lvl === 1 ? ' Can cut big stumps!' : ''}`, pick: `Breaks rocks faster.${lvl === 1 ? ' Can mine iron.' : lvl === 2 ? ' Can mine gold & gems.' : ''}`, rod: 'Bigger catch bar.', sword: `Deals ${2 + lvl * 3} damage.` };
    return m[tool] || '';
  }

  addItem(id: string, n = 1, silent = false, q = 0): boolean {
    const s = this.s; let left = n;
    const stackable = ITEMS[id]?.cat !== 'tool';
    if (stackable) for (let i = 0; i < s.invSize && left > 0; i++) { const st = s.inv[i]; if (st && st.id === id && (st.q || 0) === q && st.n < 999) { const k = Math.min(left, 999 - st.n); st.n += k; left -= k; } }
    for (let i = 0; i < s.invSize && left > 0; i++) if (!s.inv[i]) { const k = stackable ? left : 1; s.inv[i] = q ? { id, n: k, q } : { id, n: k }; left -= k; }
    if (left > 0) {
      const pt = this.ptile();
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]]) {
        if (this.map.free(pt.x + dx, pt.y + dy) || (dx === 0 && dy === 0 && !this.map.objAt(pt.x, pt.y))) { this.map.add('forage', pt.x + dx, pt.y + dy, { solid: false, data: { item: id, count: left, q } }); break; }
      }
      this.ui.toast('Backpack full! Dropped on the ground.');
    }
    if (!silent && n > 0) this.ui.toast(`+${n} ${q ? QUALITY_NAME[q] + ' ' : ''}${itemName(id)}`, id);
    this.ui.renderHotbar();
    return left === 0;
  }
  removeItem(id: string, n = 1) {
    let left = n;
    // prefer the held stack first
    const order = [this.s.slot, ...this.s.inv.map((_, i) => i).filter((i) => i !== this.s.slot)];
    for (const i of order) { const st = this.s.inv[i]; if (st?.id === id && left > 0) { const k = Math.min(st.n, left); st.n -= k; left -= k; if (st.n <= 0) this.s.inv[i] = null; } }
    this.ui.renderHotbar();
    return left === 0;
  }
  sortInventory() {
    const s = this.s; const rest: Stack[] = [];
    for (let i = 12; i < s.invSize; i++) if (s.inv[i]) { const st = s.inv[i]!; const ex = rest.find((r) => r.id === st.id && (r.q || 0) === (st.q || 0) && ITEMS[st.id].cat !== 'tool'); if (ex) ex.n += st.n; else rest.push({ ...st }); s.inv[i] = null; }
    const order = ['tool', 'seed', 'craft', 'crop', 'forage', 'fish', 'animal', 'food', 'resource', 'artifact', 'furniture', 'special', 'junk'];
    rest.sort((a, b) => order.indexOf(ITEMS[a.id].cat) - order.indexOf(ITEMS[b.id].cat) || ITEMS[a.id].name.localeCompare(ITEMS[b.id].name));
    rest.forEach((st, k) => (s.inv[12 + k] = st));
  }

  spawnParticles(x: number, y: number, col: string, n = 6, spread = 40) {
    for (let i = 0; i < n; i++) this.particles.push({ x, y, vx: (Math.random() - 0.5) * spread, vy: -Math.random() * spread - 10, life: 0.6, max: 0.6, col, size: 1 + (Math.random() < 0.3 ? 1 : 0), grav: 120 });
  }
  floater(x: number, y: number, text: string, col = '#ffffff') { this.floaters.push({ x, y, text, life: 1.2, col }); }
  ptile() { return { x: Math.floor(this.player.x / TS), y: Math.floor((this.player.y - 2) / TS) }; }
  facing() { const p = this.ptile(); const [dx, dy] = DV[this.player.dir]; return { x: p.x + dx, y: p.y + dy }; }
  isNight() { return this.s.time >= 1200 || this.s.time < 360; }
  energy(n: number) { if (this.settings.relaxed) return; this.s.energy = Math.max(-20, this.s.energy - n); if (this.s.energy <= 0 && !this.s.flags.toldTired) { this.s.flags.toldTired = true; this.ui.toast("You're exhausted! Eat something or get some sleep."); } }

  // ======================= MAPS =======================
  enterMap(id: string, tx: number, ty: number, dir: number = this.player.dir) {
    const prev = this.map?.id;
    this.autoWalk = null;
    if (prev && /^(mine|dive):/.test(prev) && !/^(mine|dive):/.test(id)) this.world.dropDynamic();
    if (prev) this.world.saveAll();
    // Moonlit Isle rises only after dusk on Midsummer: rebuild the sea if it should be there now
    if (id === 'ocean' && this.s.season === 1 && this.s.day === 12 && this.s.time >= 1080 && !this.world.maps.get('ocean')?.meta.islands?.some((i: any) => i.seed === 9006)) this.world.invalidate('ocean');
    const m = this.world.get(id);
    if (tx < 0) { const e = m.spots.entry || { x: Math.floor(m.w / 2), y: Math.floor(m.h / 2) }; tx = e.x; ty = e.y; }
    this.map = m; this.s.map = id;
    const p = this.player;
    p.x = tx * TS + 8; p.y = ty * TS + 14; p.dir = dir; p.vx = 0; p.vy = 0; p.tile = `${tx},${ty}`;
    this.fishing = null; this.ui.fishShow(false);
    this.animals = []; this.enemies = []; this.creatures = []; this.streaks = [];
    if (id === 'coop' || id === 'barn') this.spawnAnimals(id);
    if (m.meta.enemies) {
      if (!m.meta.live) m.meta.live = m.meta.enemies.map((e: any) => { const st = ENEMY_STATS[e.type]; return { type: e.type, x: e.x * TS + 8, y: e.y * TS + 12, hp: st.hp, maxHp: st.hp, speed: st.speed, dmg: st.dmg, hurt: 0, kx: 0, ky: 0, wander: 0, wx: 0, wy: 0 } as Enemy; });
      this.enemies = m.meta.live;
    }
    if (id === 'farm') this.spawnFarmCreatures();
    if (m.meta.tempCreature) this.creatures.push(m.meta.tempCreature);
    this.pet = null;
    if (this.s.pet && !this.s.flags.petAway && (id === 'farm' || id === 'house')) this.pet = { x: p.x + 16, y: p.y, dir: 0, frame: 0, anim: 0, wait: 0, tx: 0, ty: 0 };
    if (m.kind === 'dive') this.ui.oxygen(1); else this.ui.oxygen(null);
    if (m.kind === 'island' && !this.islandsToday.has(id)) {
      this.islandsToday.add(id); this.s.stats.islands++; this.ui.toast(`You landed on ${m.name}!`);
      if (this.s.stats.islands === 3) this.addGossip('islands');
      if (m.meta.moonlit) this.ui.toast('The air shimmers with moonlight. This island only appears on Midsummer night!');
    }
    if (m.kind === 'mine') {
      if (m.floor > this.s.mineDeepest && [15, 30, 45].includes(m.floor)) this.ui.toast({ 15: '❄️ The air turns icy. You have reached the Frozen Caves.', 30: '🔥 The rock glows red. Welcome to the Lava Caverns.', 45: '💎 Crystals light the walls. The Crystal Grottoes!' }[m.floor as 15]);
      if (m.floor === BOSS_FLOOR && !this.s.flags.bossDefeated) this.ui.dialog('', 'The ground shakes. Something enormous rises from the crystal floor: THE STONE KING! (Use your sword!)');
      this.s.mineDeepest = Math.max(this.s.mineDeepest, m.floor);
    }
    AD.spawnCritters(this);
    AD2.spawnSerpent(this);
    AD2.enterSunken(this);
    AD3.onEnter(this);
    AD4.onEnter(this); TW4.ensurePartySpots(this); F6.onEnter(this); AD5.onEnter(this);
    { const sn = AD4.skyNote(this); if (sn) setTimeout(() => this.ui.toast(sn), 600); }
    TW3.spawnTourists(this);
    this.updateMusic(true);
    this.ui.updateHUD();
    if (prev && prev !== id) { ST.maybeEncounter(this); TW.kidScene(this); setTimeout(() => { PR.maybeRibbon(this); PR.maybeVictory(this); }, 450); }
  }

  warpTo(id: string, tx: number, ty: number, dir?: number, sfx = 'door') {
    if (this.transitioning) return;
    this.transitioning = true;
    this.ui.fade(true);
    if (sfx) this.audio.sfx(sfx);
    setTimeout(() => {
      this.enterMap(id, tx, ty, dir ?? this.player.dir);
      this.ui.fade(false);
      setTimeout(() => (this.transitioning = false), 150);
    }, 330);
  }

  updateMusic(force = false) {
    const m = this.map; if (!m) return;
    const night = m.outdoor && this.isNight();
    const rain = m.outdoor && (this.s.weather === 'rain' || this.s.weather === 'storm');
    const f = SZ.festActive(this);
    const area = f && f.map === m.id ? f.theme || 'festival' : TW.bandstandGig(this) ? 'festival' : m.area;
    PR3.heard(this, area, m.kind === 'normal' ? this.s.season : -1);
    PR4.updateAudio(this);
    if (force || Math.floor(this.time) % 2 === 0) this.audio.setArea(area, f && f.map === m.id ? false : night, rain, m.kind === 'normal' ? this.s.season : -1);
  }

  checkWarp() {
    const p = this.player; const t = this.ptile();
    const key = `${t.x},${t.y}`;
    if (key === p.tile) return;
    p.tile = key;
    AD2.onStep(this, t.x, t.y);
    AD3.onStep(this, t.x, t.y);
    const w = this.map.warpAt(t.x, t.y);
    if (!w) return;
    if (w.to === 'greenhouse' && !this.s.greenhouseLvl) {
      this.ui.dialog('', "Grandpa Dunmore's old greenhouse. Half the glass is broken and a fern has taken over the potting bench. Bertram at Oakhart Builds could restore it.");
      p.y += 6; p.tile = ''; return;
    }
    if ((w.to === 'coop' && this.s.coopLvl === 0) || (w.to === 'barn' && this.s.barnLvl === 0)) {
      this.ui.dialog('', `The ${w.to} is falling apart. Something inside is either a raccoon or a very confident draught. Bertram at Oakhart Builds (on the mountain) could repair it.`);
      p.y += 6; p.tile = ''; return;
    }
    const interior = w.tx < 0 || !this.world.get(w.to).outdoor || !this.map.outdoor;
    this.warpTo(w.to, w.tx, w.ty, w.dir, interior ? 'door' : '');
  }

  // ======================= LOOP =======================
  update(dt: number) {
    this.input.pollGamepad();
    this.time += dt;
    this.audio.tick(dt);
    for (const pt of this.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += pt.grav * dt; pt.life -= dt; }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) { f.y -= 14 * dt; f.life -= dt; }
    this.floaters = this.floaters.filter((f) => f.life > 0);
    this.shake = Math.max(0, this.shake - dt * 3); this.flash = Math.max(0, this.flash - dt * 2);
    if (!this.playing) { this.input.endFrame(); return; }
    CO.tick(this, dt);
    TECH3.record(this, dt);
    if (CO.spectate(this)) { this.ui.update(dt); for (const n of this.npcs) this.updateNpc(n, dt); if (Math.floor(this.time * 2) !== Math.floor((this.time - dt) * 2)) this.updateMusic(); this.input.endFrame(); return; }
    if (this.photo) { PR.updatePhoto(this, dt); this.input.endFrame(); return; }

    const wasBlocking = this.ui.isBlocking();
    this.ui.update(dt);
    this.hudT -= dt;
    if (this.hudT <= 0) { this.hudT = 0.25; this.ui.updateHUD(); }
    PR.refreshSkip(this);
    if (this.cutscene && this.cutscene.stage < 3) { this.updateCutscene(dt); this.input.endFrame(); return; }
    if (this.scene) {
      PR.updateScene(this, dt);
      for (const n of this.npcs) if (n.emote) { n.emote.t -= dt; if (n.emote.t <= 0) n.emote = null; }
      SZ.updateFireworks(this, dt);
      if (this.input.wasPressed('escape') && !this.ui.dialogOpen()) PR.skipScene(this);
      this.input.endFrame(); return;
    }
    if (!this.transitioning && !this.ui.dialogOpen()) SZ.updateMini(this, dt);
    this.markerT -= dt;
    if (this.markerT <= 0) { this.markerT = 0.5; GD.updateTutorialMarker(this); }
    SZ.updateFireworks(this, dt);
    if (wasBlocking || this.transitioning || this.ui.isBlocking()) {
      if (this.fishing?.phase === 'reel' && !this.ui.dialogOpen() && this.ui.panelKind === '') this.updateReel(dt);
      this.input.endFrame(); return;
    }
    this.updateClock(dt);
    for (const n of this.npcs) if (n.emote) { n.emote.t -= dt; if (n.emote.t <= 0) n.emote = null; }
    AD.updateCritters(this, dt);
    TW3.updateTourists(this, dt); AD3.tick(this, dt); PR2.watchFps(this, dt); AD5.trackDepth(this); AD5.courierTick(this, dt);
    this.critterT -= dt; if (this.critterT <= 0) { this.critterT = 20; if (!this.critters.length) AD.spawnCritters(this); }
    if (this.autoWalk) { this.stepAutoWalk(dt); for (const n of this.npcs) this.updateNpc(n, dt); this.input.endFrame(); return; }
    this.hotkeys();
    const p = this.player;
    p.toolT = Math.max(0, p.toolT - dt);
    p.invuln = Math.max(0, p.invuln - dt);
    if (this.fishing) this.updateFishingWait(dt);
    else if (this.map.kind === 'ocean') this.moveBoat(dt);
    else if (this.map.kind === 'dive') this.moveSwim(dt);
    else this.moveWalk(dt);
    this.computeTarget();
    if (!this.fishing) {
      const im = this.input;
      const usePressed = im.wasPressed(' ') || im.mouse.leftPressed;
      const useHeld = (im.isDown(' ') || im.mouse.left) && this.isRepeatable();
      if ((usePressed || useHeld) && p.toolT <= 0) this.useHeld(im.mouse.leftPressed);
      if (im.wasPressed('e', 'enter') || im.mouse.rightPressed) this.interact(im.mouse.rightPressed);
      if (im.wasPressed('g')) this.giftFacing();
      if (im.wasPressed('f')) { const h = this.held(); if (h && (ITEMS[h.id].energy || ITEMS[h.id].hp) && ITEMS[h.id].cat !== 'tool') this.eat(h.id); }
    } else if (this.input.wasPressed(' ', 'e') || this.input.mouse.leftPressed) this.fishPress();
    for (const n of this.npcs) this.updateNpc(n, dt);
    this.updateAnimals(dt); this.updatePet(dt); this.updateCreatures(dt); this.updateEnemies(dt); this.updateStreaks(dt);
    if (this.map.kind === 'ocean') AD2.updateSerpent(this, dt);
    if (this.map.kind === 'dive' && !this.map.meta.noAir) {
      this.oxygen -= dt * AD4.pressure(this); this.ui.oxygen(this.oxygen / (this.map.meta.deep ? 90 : 60));
      if (this.oxygen <= 0) { this.ui.toast('Out of air! You kick for the surface.'); this.energy(20); this.surface(); }
    }
    if (this.s.weather === 'storm' && this.map.outdoor && Math.random() < dt * 0.05) { this.flash = 0.7; this.shake = 0.3; }
    if (Math.floor(this.time * 2) !== Math.floor((this.time - dt) * 2)) this.updateMusic();
    this.checkWarp();
    this.input.endFrame();
  }

  /** Walk the player to a tile along a path (used by the Mayor's tour). Falls back to a teleport if no path exists. */
  walkTo(tx: number, ty: number, done: () => void) {
    const pt = this.ptile();
    const path = findPath(this.map, pt.x, pt.y, tx, ty, 9000);
    if (!path || path.length > 80) { this.player.x = tx * TS + 8; this.player.y = ty * TS + 14; done(); return; }
    this.autoWalk = { path, done, t: 0 };
  }
  stepAutoWalk(dt: number) {
    const w = this.autoWalk!, p = this.player;
    w.t += dt;
    if (w.t > 20 && w.path.length) { const last = w.path[w.path.length - 1]; p.x = last.x * TS + 8; p.y = last.y * TS + 14; w.path = []; }
    if (!w.path.length) { this.autoWalk = null; p.frame = 0; w.done(); return; }
    const nx = w.path[0].x * TS + 8, ny = w.path[0].y * TS + 14;
    const dx = nx - p.x, dy = ny - p.y, d = Math.hypot(dx, dy), sp = 70 * dt;
    if (d <= sp) { p.x = nx; p.y = ny; w.path.shift(); }
    else { p.x += (dx / d) * sp; p.y += (dy / d) * sp; p.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0; }
    p.anim += dt * 8; p.frame = Math.floor(p.anim) % 4;
  }

  isRepeatable() {
    const h = this.held(); if (!h) return false;
    const it = ITEMS[h.id];
    return (it.cat === 'tool' && !['rod', 'pail', 'shears', 'net'].includes(it.tool!)) || it.cat === 'seed';
  }

  hotkeys() {
    const im = this.input, s = this.s;
    HOTKEYS.forEach((k, i) => { if (im.wasPressed(k)) { s.slot = i; this.ui.renderHotbar(); } });
    if (im.mouse.wheel) { s.slot = (s.slot + (im.mouse.wheel > 0 ? 1 : 11)) % 12; this.ui.renderHotbar(); }
    if (im.wasPressed('i', 'tab')) this.ui.openInventory();
    if (im.wasPressed('j')) this.ui.openJournal();
    if (im.wasPressed('r')) this.ui.openRelationships();
    if (im.wasPressed('h')) this.ui.openHelp();
    if (im.wasPressed('c')) this.ui.openCalendar();
    if (im.wasPressed('k')) this.ui.openCrafting();
    if (im.wasPressed('m')) this.ui.openMap();
    if (im.wasPressed('p')) PR.togglePhoto(this);
    if (im.wasPressed('escape')) this.ui.openMenu();
  }

  updateClock(dt: number) {
    const s = this.s;
    this.minuteAcc += dt / 0.7;
    while (this.minuteAcc >= 1) {
      this.minuteAcc -= 1;
      s.time += 1;
      this.onMinute();
      // relaxed mode: the clock waits at 1:50am instead of making you faint
      // a co-op guest's day ends when the host goes to bed
      if (CO.isGuest(this) && s.time >= 1550) { s.time = 1550; return; }
      if (this.settings.relaxed && s.time >= 1550) { s.time = 1550; if (!s.flags.toldRelaxed) { s.flags.toldRelaxed = true; this.ui.toast('Relaxed mode: the night waits for you. Head to bed whenever you like.'); } return; }
      if (s.time >= 1560) { this.passOut(); return; }
    }
  }

  onMinute() {
    const s = this.s, m = this.map;
    if (s.time === 1440) this.ui.toast("It's midnight. You're getting sleepy...");
    if (s.time === 1530) this.ui.toast("It's very late! Get to bed before 2am!");
    // shooting stars
    if (m.outdoor && m.kind !== 'dive' && s.time >= 1200 && s.weather !== 'rain' && s.weather !== 'storm' && Math.random() < 0.006) this.spawnStar();
    for (const o of [...m.objs]) if (o.kind === 'star' && s.time > o.data.expire) { m.remove(o); }
    AD2.eventMinute(this);
    F4.onMinute(this);
    if (s.time % 60 === 0) ACHV.checkAchievements(this);
  }

  // ======================= MOVEMENT =======================
  collides(x: number, y: number, hw = 5) {
    const m = this.map;
    for (const [px, py] of [[x - hw, y - 5], [x + hw, y - 5], [x - hw, y - 1], [x + hw, y - 1]]) { const tx = Math.floor(px / TS), ty = Math.floor(py / TS); if (m.solidAt(tx, ty) && !AD4.surfable(this, tx, ty)) return true; }
    return false;
  }
  inputVec() {
    const im = this.input; let mx = 0, my = 0;
    if (im.isDown('a', 'arrowleft')) mx -= 1; if (im.isDown('d', 'arrowright')) mx += 1;
    if (im.isDown('w', 'arrowup')) my -= 1; if (im.isDown('s', 'arrowdown')) my += 1;
    if (mx || my) this.mouseMode = false;
    if (im.mouse.moved) { this.mouseMode = true; im.mouse.moved = false; }
    const l = Math.hypot(mx, my) || 1;
    return { mx: mx / l, my: my / l, any: mx !== 0 || my !== 0 };
  }
  moveWalk(dt: number) {
    const p = this.player, s = this.s;
    const { mx, my, any } = this.inputVec();
    if (p.toolT > 0) { p.moving = false; return; }
    let sp = 72 * F6.rideSpeed(this);
    if (this.input.isDown('shift')) sp *= 0.5;
    if (s.energy <= 0) sp *= 0.6;
    if (s.speedUntil > s.time) sp *= 1.3;
    p.moving = any;
    if (any) {
      if (Math.abs(mx) > Math.abs(my)) p.dir = mx < 0 ? 1 : 2; else p.dir = my < 0 ? 3 : 0;
      const nx = p.x + mx * sp * dt, ny = p.y + my * sp * dt;
      if (!this.collides(nx, p.y)) p.x = nx;
      else if (!my) { for (const nudge of [-1, 1]) if (!this.collides(nx, p.y + nudge * 3)) { p.y += nudge * sp * dt * 0.7; break; } }
      if (!this.collides(p.x, ny)) p.y = ny;
      else if (!mx) { for (const nudge of [-1, 1]) if (!this.collides(p.x + nudge * 3, ny)) { p.x += nudge * sp * dt * 0.7; break; } }
      p.anim += dt * 8; p.frame = Math.floor(p.anim) % 4;
    } else { p.frame = 0; p.anim = 0; }
  }
  moveSwim(dt: number) {
    const p = this.player;
    const { mx, my, any } = this.inputVec();
    p.vx += mx * 220 * dt; p.vy += my * 220 * dt;
    p.vx *= Math.pow(0.12, dt); p.vy *= Math.pow(0.12, dt);
    const sp = Math.hypot(p.vx, p.vy); if (sp > 60) { p.vx *= 60 / sp; p.vy *= 60 / sp; }
    if (any) { if (Math.abs(mx) > Math.abs(my)) p.dir = mx < 0 ? 1 : 2; else p.dir = my < 0 ? 3 : 0; }
    const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
    if (!this.collides(nx, p.y)) p.x = nx; else p.vx *= -0.3;
    if (!this.collides(p.x, ny)) p.y = ny; else p.vy *= -0.3;
    p.anim += dt * (sp > 5 ? 5 : 1.5); p.frame = Math.floor(p.anim) % 4;
    // auto-collect forage by swimming over it
    const t = this.ptile(); const o = this.map.objAt(t.x, t.y);
    if (o?.kind === 'forage') this.pickup(o);
  }
  moveBoat(dt: number) {
    const p = this.player, m = this.map;
    const { mx, my } = this.inputVec();
    p.vx += mx * 110 * dt; p.vy += my * 110 * dt;
    AD.seaWind(this, dt);
    p.vx *= Math.pow(0.35, dt); p.vy *= Math.pow(0.35, dt);
    const sp = Math.hypot(p.vx, p.vy); if (sp > 95) { p.vx *= 95 / sp; p.vy *= 95 / sp; }
    if (sp > 4) { const target = Math.atan2(p.vy, p.vx); let d = target - p.boatAng; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; p.boatAng += d * Math.min(1, dt * 4); }
    if (sp > 20 && Math.random() < dt * 20) this.particles.push({ x: p.x - Math.cos(p.boatAng) * 14, y: p.y - Math.sin(p.boatAng) * 6 + 4, vx: 0, vy: 0, life: 0.8, max: 0.8, col: '#e0f4ff', size: 1, grav: 0 });
    const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
    const tx = Math.floor(nx / TS), ty = Math.floor(ny / TS);
    const t = m.get(tx, ty);
    if (!m.inb(tx, ty)) { p.vx *= -0.5; p.vy *= -0.5; return; }
    if (t === T.Reef) { p.vx *= -0.6; p.vy *= -0.6; this.shake = 0.2; this.audio.sfx('hit'); return; }
    if (t === T.Sand || t === T.Grass || t === T.DarkGrass) {
      if (ty <= 1) { this.warpTo('beach', 41, 31, 3, 'splash'); return; }
      const isl = (m.meta.islands as any[]).find((i) => Math.hypot(i.cx - tx, i.cy - ty) <= i.r + 2);
      if (isl) { this.oceanReturn = { x: Math.floor(p.x / TS), y: Math.floor(p.y / TS) }; p.vx = p.vy = 0; this.warpTo(`island:${isl.seed}`, -1, -1, 3, 'splash'); return; }
    }
    p.x = nx; p.y = ny;
  }

  computeTarget() {
    const pt = this.ptile();
    this.showTarget = this.map.kind !== 'ocean' && this.map.kind !== 'dive';
    if (this.mouseMode) {
      const mt = this.ren.screenToTile(this.input.mouse.x, this.input.mouse.y);
      if (Math.abs(mt.x - pt.x) <= 1 && Math.abs(mt.y - pt.y) <= 1 && !(mt.x === pt.x && mt.y === pt.y)) {
        this.target = mt;
        const dx = mt.x - pt.x, dy = mt.y - pt.y;
        if (!this.player.moving && this.player.toolT <= 0) this.player.dir = Math.abs(dx) >= Math.abs(dy) && dx !== 0 ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0;
        return;
      }
    }
    this.target = this.facing();
  }
  faceMouse() {
    const p = this.player;
    const k = this.ren.res / this.ren.scale;
    const mx = this.input.mouse.x * k + this.ren.camX, my = this.input.mouse.y * k + this.ren.camY;
    const dx = mx - p.x, dy = my - (p.y - 8);
    p.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0;
    this.target = this.facing();
  }

  // ======================= USING ITEMS =======================
  useHeld(fromMouse: boolean) {
    if (fromMouse && this.input.mouse.leftPressed && PR2.clickToWalk(this)) return;
    const h = this.held(); if (!h) return;
    if (fromMouse && this.mouseMode) {
      const mt = this.ren.screenToTile(this.input.mouse.x, this.input.mouse.y), pt = this.ptile();
      if (Math.abs(mt.x - pt.x) > 1 || Math.abs(mt.y - pt.y) > 1) this.faceMouse();
    }
    const it = ITEMS[h.id];
    if ((this.map.kind === 'ocean' || this.map.kind === 'dive') && !(it.tool === 'sword' && AD5.swordAllowed(this))) return;
    if (it.cat === 'tool') return this.useTool(it.tool!);
    if (it.cat === 'seed') return this.plant(h.id);
    if (h.id === 'lime') return F3.applyLime(this);
    if (h.id === 'trellis') return F3.applyTrellis(this);
    if (h.id === 'treasure_map') return AD2.useTreasureMap(this);
    if (h.id === 'cold_frame' || h.id === 'shade_cloth') return F4.applyCover(this, h.id);
    if (h.id === 'tapper') return F4.applyTapper(this);
    if (h.id === 'herbal_spray') return F6.applySpray(this);
    if (h.id === 'horse_whistle') return F6.toggleRide(this);
    if (h.id === 'balloon') { AD3.placeBalloon(this); return; }
    if (h.id === 'grow_tank') { const m = this.map, t = this.target!; if (m.id !== 'mushcave') { this.ui.toast('Grow tanks go in your Mushroom Cave, where it is dark and damp.'); return; } if (!m.free(t.x, t.y)) { this.ui.toast("Can't place that there."); return; } m.add('growtank', t.x, t.y, { data: { item: 'grow_tank', crop: null } }); this.removeItem('grow_tank', 1); this.audio.sfx('hoe'); return; }
    if (it.place && F4.place(this, h.id)) return;
    if (it.place && F3.place(this, h.id)) return;
    if (it.place && FP.placeFarmThing(this, h.id)) return;
    if (it.place) return this.placeCraft(h.id);
    if (h.id === 'compost') return this.applyCompost();
    if (h.id === 'present') return SZ.openPresent(this);
    if (it.furn) return this.placeFurniture(h.id);
    if (h.id === 'hay') { const o = this.map.objAt(this.target!.x, this.target!.y); if (o?.kind === 'trough') return this.feed(); }
    if (it.energy || it.hp) {
      if (this.input.mouse.leftPressed || this.input.wasPressed(' ')) this.ui.dialog('', `Eat the ${it.name}?`, { choices: [{ label: 'Yes, eat it', fn: () => this.eat(h.id) }, { label: 'No' }] });
      return;
    }
  }

  eat(id: string) {
    const it = ITEMS[id]; const s = this.s;
    if (!this.removeItem(id, 1)) return;
    this.audio.sfx('eat');
    let e = it.energy || 0, hp = it.hp || 0;
    if (id === 'mystery_pie') {
      const r = Math.random();
      if (r < 0.35) { e = 150; this.ui.toast('Surprisingly delicious! +150 energy'); }
      else if (r < 0.6) { e = -20; this.ui.toast("It tastes like regret. And possibly socks. -20 energy"); }
      else if (r < 0.85) { s.speedUntil = s.time + 180; e = 30; this.ui.toast('You feel zoomy!'); }
      else { this.ui.toast('You can hear colours now. That is the only effect.'); }
    }
    if (id === 'coffee') s.speedUntil = s.time + 120;
    s.energy = Math.min(s.maxEnergy, s.energy + e); s.hp = Math.min(s.maxHp, s.hp + hp);
    this.floater(this.player.x, this.player.y - 30, `+${e} energy`, '#8aff6a');
    this.ui.updateHUD();
  }

  startTool(kind: string, cost = 2) {
    const p = this.player;
    p.toolT = p.toolDur = kind === 'sword' ? 0.22 : 0.3; p.toolKind = kind;
    const lvl = this.s.tools[kind] || 0;
    if (cost) this.energy(Math.max(1, cost - Math.floor(lvl / 2)));
  }

  lineTiles(n: number) {
    const t = this.target!; const [dx, dy] = DV[this.player.dir];
    const pt = this.ptile();
    const lineDir = (t.x - pt.x === dx && t.y - pt.y === dy) ? [dx, dy] : [dx, dy];
    return Array.from({ length: n }, (_, k) => ({ x: t.x + lineDir[0] * k, y: t.y + lineDir[1] * k }));
  }

  useTool(kind: string) {
    const s = this.s, m = this.map, t = this.target!;
    if (s.energy <= -15 && kind !== 'sword') { this.ui.toast('Too exhausted to work. Eat something or sleep!'); return; }
    const lvl = s.tools[kind] || 0;
    const o = m.objAt(t.x, t.y);
    switch (kind) {
      case 'hoe': {
        this.startTool('hoe'); this.audio.sfx('hoe');
        if (AD2.digTreasure(this, t.x, t.y)) return;
        if (o?.kind === 'digspot') { this.dig(o); return; }
        if (o?.kind === 'fossildig') { AD3.digFossil(this, o); return; }
        if (m.id === 'mountain' && t.x === m.meta.lantern.x && t.y === m.meta.lantern.y && !s.flags.lanternFound) {
          s.flags.lanternFound = true; this.addItem('lantern'); this.audio.sfx('solve');
          this.ui.dialog('', "Your hoe clanks against something metal! It's a dented old lantern. This must be Hob's!"); return;
        }
        if (!m.farmable) { if (!s.flags.toldTill) { s.flags.toldTill = true; this.ui.toast('You can only till soil on your farm (but you can dig up wriggling spots anywhere).'); } return; }
        for (const tt of this.lineTiles([1, 2, 3, 5, 7][lvl])) {
          const ob = m.objAt(tt.x, tt.y);
          if (ob?.kind === 'digspot') { this.dig(ob); continue; }
          if (!ob && TILLABLE.has(m.get(tt.x, tt.y))) { m.set(tt.x, tt.y, T.Tilled); this.tutEvent('till'); F3.soilTip(this, tt.x, tt.y); this.spawnParticles(tt.x * TS + 8, tt.y * TS + 8, '#7a4f2c', 4); if (s.weather === 'rain' || s.weather === 'storm') m.watered.add(m.i(tt.x, tt.y)); }
        }
        return;
      }
      case 'can': {
        // The can holds a limited number of uses and only refills at fresh water (ponds, rivers, lakes).
        const cap = FP.canCapacity(lvl);
        if (s.flags.water === undefined) s.flags.water = cap;
        if (FISHABLE.has(m.get(t.x, t.y))) {
          if (!FP.isFreshWater(m, t.x, t.y)) { this.ui.toast("That's salt water. Your crops would hate it. Find a pond or river."); return; }
          this.startTool('can', 0); s.flags.water = cap; this.audio.sfx('water'); this.floater(this.player.x, this.player.y - 30, `Refilled! (${cap}/${cap})`, '#8ad0ff'); this.ui.renderHotbar(); return;
        }
        if (s.flags.water <= 0) { this.audio.sfx('wrong'); this.ui.toast('Your watering can is empty! Refill it at a pond or river.'); return; }
        this.startTool('can'); this.audio.sfx('water');
        s.flags.water--;
        for (const tt of this.lineTiles([1, 2, 3, 5, 7][lvl])) {
          if (m.get(tt.x, tt.y) === T.Tilled) { m.watered.add(m.i(tt.x, tt.y)); this.tutEvent('water'); }
          for (let k = 0; k < 4; k++) this.particles.push({ x: tt.x * TS + 4 + Math.random() * 8, y: tt.y * TS + 2, vx: 0, vy: 20, life: 0.4, max: 0.4, col: '#8ad0ff', size: 1, grav: 80 });
        }
        if (s.flags.water === 3) this.ui.toast('Your watering can is nearly empty.');
        if (s.flags.water === 0) this.floater(this.player.x, this.player.y - 30, 'Empty!', '#ff9a8a');
        this.ui.renderHotbar();
        return;
      }
      case 'spade': F4.useSpade(this); return;
      case 'net': this.startTool('net', 1); this.audio.sfx('swing'); AD.netSwing(this); return;
      case 'axe': {
        this.startTool('axe');
        if (!o) { this.audio.sfx('swing'); return; }
        if (FP.hitBigThing(this, o, 'axe', lvl)) return;
        if (o.kind === 'fruittree') { this.audio.sfx('hit'); this.ui.toast("You can't bring yourself to chop down a fruit tree."); return; }
        if (o.kind === 'tree') {
          this.audio.sfx('chop'); this.tutEvent('chop'); o.hp! -= 1 + lvl; o.data.shake = 2; setTimeout(() => o.data && (o.data.shake = 0), 200);
          this.spawnParticles(o.x * TS + 8, o.y * TS - 6, o.data.t === 'palm' ? '#5ac050' : '#4fa84a', 5);
          if (o.hp! <= 0) {
            m.remove(o); this.audio.sfx('break'); this.shake = 0.2;
            this.addItem('wood', 4 + Math.floor(Math.random() * 4), true); this.floater(o.x * TS + 8, o.y * TS - 10, '+Wood', '#ffe0a0');
            if (Math.random() < 0.5) this.addItem('sap', 1, true);
            if (o.data.t === 'palm' && Math.random() < 0.4) this.addItem('coconut', 1);
            if (o.data.tap) this.addItem('tapper', 1, true);
            if (m.farmable || m.id === 'forest') m.add('stump', o.x, o.y, { hp: 4, data: { big: false } });
          }
        } else if (o.kind === 'stump') {
          if (o.data?.big && lvl < 1) { this.audio.sfx('hit'); this.ui.toast('This stump is too tough! You need a Copper axe or better.'); return; }
          this.audio.sfx('chop'); this.tutEvent('chop'); o.hp! -= 1 + lvl;
          if (o.hp! <= 0) { m.remove(o); this.audio.sfx('break'); this.addItem('wood', 2, true); if (o.data?.big) this.addItem('hardwood', 2); else this.floater(o.x * TS + 8, o.y * TS, '+Wood', '#ffe0a0'); }
        } else if (o.kind === 'weed') this.cutWeed(o);
        else if (o.kind === 'furn' || o.kind === 'decor' || o.kind === 'fence') { this.audio.sfx('hit'); this.ui.toast("Let's not chop that. Bertram worked hard on it."); }
        else this.audio.sfx('swing');
        return;
      }
      case 'pick': {
        this.startTool('pick');
        if (o && FP.hitBigThing(this, o, 'pick', lvl)) return;
        if (o && ['machine', 'beehive', 'storage', 'sprinkler', 'qsprinkler', 'scarecrow', 'gardenlamp', ...F3.PICKUP_KINDS, ...F4.PICKUP_KINDS, 'wstation', 'wormbin', 'toursign', 'growtank'].includes(o.kind)) {
          if (o.kind === 'cask' && o.data.id) { this.ui.toast('Take what is ageing out of the cask first.'); return; }
          if (o.kind === 'storage' && o.data.items.some((x: any) => x)) { this.ui.toast('Empty the chest before picking it up.'); return; }
          if (o.kind === 'machine' && o.data.input) { this.ui.toast("It's busy working. Wait until it's done."); return; }
          m.remove(o); this.addItem(o.data.item || (o.kind === 'qsprinkler' ? 'quality_sprinkler' : o.kind === 'gardenlamp' ? 'garden_lamp' : o.kind), 1); this.audio.sfx('pickup'); return;
        }
        if (o?.kind === 'rock' || o?.kind === 'boulder') {
          const ore = o.data?.ore;
          const need = o.kind === 'boulder' ? 1 : ore === 'iron' ? 1 : ore === 'gold' || ore === 'gem' ? 2 : 0;
          if (lvl < need) { this.audio.sfx('pick'); this.ui.toast(`Too hard! This needs a${need === 1 ? ' Copper' : 'n Iron'} pickaxe or better.`); return; }
          this.audio.sfx('pick'); o.hp! -= 1 + lvl; o.data = o.data || {}; o.data.shake = 1.5; setTimeout(() => o.data && (o.data.shake = 0), 150);
          this.spawnParticles(o.x * TS + 8, o.y * TS + 8, '#9a9a9a', 4);
          if (o.hp! <= 0) this.breakRock(o);
          return;
        }
        if (!o && m.get(t.x, t.y) === T.Tilled) { m.set(t.x, t.y, T.Grass); m.watered.delete(m.i(t.x, t.y)); this.audio.sfx('hoe'); return; }
        if (o?.kind === 'crop' && o.data.dead) { m.remove(o); this.audio.sfx('cut'); return; }
        this.audio.sfx('swing');
        return;
      }
      case 'scythe': {
        this.startTool('scythe', 0); this.audio.sfx('swing');
        const [dx, dy] = DV[this.player.dir];
        for (const tt of [t, { x: t.x + dy, y: t.y + dx }, { x: t.x - dy, y: t.y - dx }]) {
          const ob = m.objAt(tt.x, tt.y);
          if (ob?.kind === 'weed') this.cutWeed(ob);
          else if (ob?.kind === 'crop') { if (ob.data.dead) { m.remove(ob); this.audio.sfx('cut'); } else this.harvest(ob, true); }
        }
        return;
      }
      case 'rod': return this.startFishing();
      case 'sword': {
        this.startTool('sword', 0); this.audio.sfx('swing');
        const [dx, dy] = DV[this.player.dir];
        const hx = this.player.x + dx * 14, hy = this.player.y - 6 + dy * 14;
        for (const e of this.enemies) {
          if (Math.hypot(e.x - hx, e.y - 6 - hy) < 18) {
            e.hp -= 2 + lvl * 3; e.hurt = 0.2; e.kx = dx * 160; e.ky = dy * 160; this.audio.sfx('hit');
            this.floater(e.x, e.y - 18, `${2 + lvl * 3}`, '#ffd040');
            if (e.hp <= 0) this.killEnemy(e);
          }
        }
        if (o?.kind === 'weed') this.cutWeed(o);
        return;
      }
      case 'pail': case 'shears': {
        const a = this.animalAt(t);
        this.startTool(kind, 1);
        if (!a) { this.ui.toast(kind === 'pail' ? 'Use the pail on a cow or goat.' : 'Use the shears on a sheep.'); return; }
        const def = ANIMALS[a.a.type];
        if (def.tool !== kind) { this.ui.toast(`${a.a.name} looks at you, deeply confused.`); return; }
        if (!a.a.produce) { this.ui.toast(`${a.a.name} has nothing to give today.`); return; }
        this.addItem(a.a.produce, 1, false, F4.glossyBoost(a.a, 0)); a.a.produce = null; this.audio.sfx(kind === 'pail' ? 'moo' : 'cut');
        a.a.heart = Math.min(1000, a.a.heart + 5);
        return;
      }
    }
  }

  cutWeed(o: Obj) {
    this.map.remove(o); this.audio.sfx('cut'); this.tutEvent('weed');
    this.spawnParticles(o.x * TS + 8, o.y * TS + 8, '#5aaa40', 5);
    if (Math.random() < 0.6) this.addItem('fiber', 1, true);
    if (this.s.barnLvl > 0 && Math.random() < 0.35) { this.addItem('hay', 1, true); this.floater(o.x * TS + 8, o.y * TS, '+Hay', '#ffe080'); }
  }

  breakRock(o: Obj) {
    const m = this.map; const ore = o.data?.ore;
    m.remove(o); this.audio.sfx('break'); this.tutEvent('rock');
    const drops: [string, number][] = [];
    if (o.kind === 'boulder') drops.push(['stone', 15]);
    else {
      drops.push(['stone', 1 + (Math.random() < 0.4 ? 1 : 0)]);
      if (ore === 'copper' || ore === 'iron' || ore === 'gold') drops.push([ore, 1 + Math.floor(Math.random() * 2)]);
      if (ore === 'coal') drops.push(['coal', 1]);
      if (o.data?.obsidian) drops.push(['obsidian', 1 + (Math.random() < 0.3 ? 1 : 0)]);
      if (ore === 'gem') {
        const f = m.floor; const r = Math.random();
        const theme = m.meta.theme;
        drops.push([theme === 'crystal' && r < 0.04 ? 'prismatic_shard' : f >= 25 && r < 0.15 ? 'emerald' : (f >= 12 || m.kind === 'island' || theme === 'lava') && r < 0.45 ? 'fire_quartz' : r < 0.7 ? 'amethyst' : 'quartz', 1]);
      }
      if (Math.random() < 0.04) drops.push(['clay', 1]);
      const art = m.kind === 'mine' ? SZ.rollArtifact('mine', m.floor) : null;
      if (art) { drops.push([art, 1]); setTimeout(() => this.artifactNote(art), 0); }
    }
    for (const [id, n] of drops) this.addItem(id, n, true);
    this.floater(o.x * TS + 8, o.y * TS, drops.map(([id, n]) => `+${n} ${itemName(id)}`).join(' '), '#e0e0ff');
    if (m.kind === 'mine' && o.kind === 'rock') {
      m.meta.rocks--;
      if (!m.meta.ladder && (Math.random() < 0.05 || m.meta.rocks <= 0 || (m.meta.rocks < 15 && Math.random() < 0.2))) {
        m.meta.ladder = true; m.add('ladder', o.x, o.y, { solid: false }); this.audio.sfx('ladder'); this.ui.toast('You found a ladder down!');
      }
    }
  }

  dig(o: Obj) {
    this.map.remove(o);
    const r = Math.random();
    const island = this.map.kind === 'island';
    const loot = SZ.rollArtifact(island ? 'island' : 'dig') || (island ? (r < 0.3 ? 'old_coin' : r < 0.6 ? 'clay' : r < 0.8 ? 'coconut' : 'pearl') : r < 0.25 ? 'clay' : r < 0.45 ? 'sock' : r < 0.6 ? 'old_coin' : r < 0.8 ? 'stone' : r < 0.92 ? 'copper' : 'amethyst');
    this.addItem(loot);
    this.artifactNote(loot);
    this.spawnParticles(o.x * TS + 8, o.y * TS + 8, '#7a4f2c', 8);
    if (loot === 'sock') this.floater(this.player.x, this.player.y - 30, 'A sock?!', '#a0d0ff');
  }

  artifactNote(id: string) {
    const i = MUSEUM_IDS.indexOf(id);
    if (i >= 0 && !this.s.museum[i] && !this.s.flags['seen_' + id]) { this.s.flags['seen_' + id] = true; this.ui.toast(`New find: ${itemName(id)}! The museum in town would love it.`, id); }
  }

  plant(id: string) {
    const m = this.map, t = this.target!, s = this.s;
    if (m.get(t.x, t.y) !== T.Tilled || m.objAt(t.x, t.y)) { if (!m.farmable) this.ui.toast('Plant seeds in tilled soil on your farm.'); return; }
    const cd = CROPS[ITEMS[id].crop!];
    if (!cd.seasons.includes(s.season) && !s.creatures.emberbeetle && !m.meta.greenhouse) { this.ui.toast(`${cd.name} won't grow in ${SEASONS[s.season]}. (It would in a greenhouse!)`); return; }
    const heir = F4.isHeirloomSeed(this.held());
    this.removeItem(id, 1);
    m.add('crop', t.x, t.y, { solid: false, data: heir ? { crop: cd.id, grown: 0, heirloom: true } : { crop: cd.id, grown: 0 } });
    this.tutEvent('plant');
    const tipKey = `tipThrive_${cd.id}_${s.season}`;
    if (!s.flags[tipKey]) {
      s.flags[tipKey] = true;
      if (cd.best === s.season) this.ui.toast(`${cd.name} thrives in ${SEASONS[s.season]}! ✨ Faster growth and bigger harvests.`);
      else if (cd.seasons.includes(s.season)) this.ui.toast(`${cd.name} will grow, but it thrives in ${SEASONS[cd.best]}. Expect slower growth now.`);
    }
    this.audio.sfx('hoe');
    this.player.toolT = 0.15; this.player.toolKind = '';
  }

  harvest(o: Obj, scythe = false) {
    const cd = CROPS[o.data.crop]; const s = this.s;
    if (F3.clearPest(this, o)) return false;
    if (F6.harvestBlock(this, o)) return false;
    if (o.data.dead) { this.ui.toast('This crop has withered. Clear it with a scythe or pickaxe.'); return false; }
    if (o.data.grown < cd.days) {
      if (!scythe) {
        const left = cd.days - o.data.grown;
        const mood = cd.best === s.season ? 'Thriving ✨' : `Growing slowly (prefers ${SEASONS[cd.best]})`;
        this.ui.toast(`${cd.name}: ${left} day${left > 1 ? 's' : ''} to go · ${mood} · ${this.map.watered.has(this.map.i(o.x, o.y)) ? 'Watered ✓' : 'Needs water!'}${o.data.fert ? ' · Composted' : ''}`);
      }
      return false;
    }
    if (F4.harvestSeeded(this, o)) return true;
    let n = 1;
    if (o.data.heirloom) n++;
    const gh = !!this.map.meta.greenhouse;
    const thriving = !gh && cd.best === s.season;
    if (o.data.trellis && cd.regrow && Math.random() < 0.5) n++;
    if (s.creatures.sprite && Math.random() < (s.flags.evo_sprite ? 0.35 : 0.2)) { n = 2; this.floater(o.x * TS + 8, o.y * TS - 16, 'Double!', '#9affe0'); }
    if (thriving && Math.random() < 0.3) { n++; this.floater(o.x * TS + 8, o.y * TS - 22, 'Thriving harvest!', '#b8ff8a'); }
    if (o.data.fert && Math.random() < 0.25) n++;
    if (cd.id === 'blueberry' || cd.id === 'cranberry') n += 1;
    const q = FP.rollQuality(o, thriving, (this.map.id === 'farm' ? F3.soilMatch(this, this.map, o) * 0.1 : 0.05) + (o.data.heirloom ? 0.15 : 0) + (o.data.cover === 'cloth' ? 0.12 : 0) + (s.creatures.lumiwing ? 0.1 : 0) + F5.pollinationBonus(o) + F6.vineyardBonus(this.map, cd.id));
    if (q === 3) s.tally.iridium = (s.tally.iridium || 0) + 1;
    this.addItem(cd.id, n, true, q);
    this.floater(o.x * TS + 8, o.y * TS - 6, `+${n} ${q ? QUALITY_NAME[q] + ' ' : ''}${cd.name}`, q === 3 ? '#e0a0ff' : q === 2 ? '#ffe060' : q === 1 ? '#e0e8f0' : '#ffffff');
    this.audio.sfx('harvest'); this.spawnParticles(o.x * TS + 8, o.y * TS + 4, cd.color, 6);
    if (cd.regrow) { o.data.grown = cd.days - Math.max(1, cd.regrow - (o.data.trellis ? 1 : 0)); }
    else { this.map.remove(o); if (o.data.cover) this.addItem(o.data.cover === 'frame' ? 'cold_frame' : 'shade_cloth', 1, true); }
    return true;
  }

  placeCraft(id: string) {
    const m = this.map, t = this.target!; const kind = ITEMS[id].place!;
    if (m.id !== 'farm' && !(m.id === 'greenhouse' && kind !== 'scarecrow')) { this.ui.toast(`Place the ${ITEMS[id].name.toLowerCase()} on your farm.`); return; }
    if (!m.free(t.x, t.y) || m.warpAt(t.x, t.y)) { this.ui.toast("Can't place that there."); return; }
    const placed = m.add(kind, t.x, t.y, { solid: kind !== 'toursign', data: { item: id } });
    if (kind === 'toursign') F5.placeSign(this, placed);
    this.removeItem(id, 1); this.audio.sfx('hoe');
    this.player.toolT = 0.2; this.player.toolKind = '';
    if (kind === 'scarecrow' && !this.s.flags.toldCrow) { this.s.flags.toldCrow = true; this.ui.toast('Crows will steer clear of crops within 8 tiles of the scarecrow.'); }
  }
  applyCompost() {
    const o = this.map.objAt(this.target!.x, this.target!.y);
    if (o?.kind !== 'crop' || o.data.dead) { this.ui.toast('Use compost on a planted crop.'); return; }
    if (o.data.fert) { this.ui.toast('This crop is already composted.'); return; }
    o.data.fert = true; this.removeItem('compost', 1); this.audio.sfx('hoe');
    this.spawnParticles(o.x * TS + 8, o.y * TS + 12, '#6a4a2a', 6);
  }

  placeFurniture(id: string) {
    const m = this.map, t = this.target!; const f = ITEMS[id].furn!;
    if (m.id !== 'house') { this.ui.toast('Furniture can only be placed inside your house.'); return; }
    let x = t.x, y = t.y;
    if (this.player.dir === 3) y = t.y - f.h + 1;
    if (!m.free(x, y, f.w, f.h) || y < 2) { this.ui.toast("It doesn't fit there."); return; }
    const pt = this.ptile(); if (pt.x >= x && pt.x < x + f.w && pt.y >= y && pt.y < y + f.h) return;
    m.add('furn', x, y, { w: f.w, h: f.h, solid: f.solid, data: { item: id } });
    this.s.furniture.push({ id, x, y });
    this.removeItem(id, 1); this.audio.sfx('door');
  }

  // ======================= INTERACTION =======================
  npcAt(t: { x: number; y: number }): Npc | null {
    let best: Npc | null = null, bd = 1e9;
    for (const n of this.npcs) {
      if (n.map !== this.map.id) continue;
      const d = Math.hypot(n.x - (t.x * TS + 8), n.y - 6 - (t.y * TS + 8));
      if (d < 15 && d < bd) { bd = d; best = n; }
    }
    return best;
  }
  animalAt(t: { x: number; y: number }) { return this.animals.find((a) => Math.hypot(a.x - (t.x * TS + 8), a.y - 6 - (t.y * TS + 8)) < 14) || null; }

  interact(fromMouse = false) {
    if (fromMouse && this.mouseMode) {
      const mt = this.ren.screenToTile(this.input.mouse.x, this.input.mouse.y), pt = this.ptile();
      const n = this.npcAt(mt);
      if (n && Math.hypot(n.x - this.player.x, n.y - this.player.y) < 40) return this.talk(n);
      if (Math.abs(mt.x - pt.x) > 1 || Math.abs(mt.y - pt.y) > 1) this.faceMouse();
    }
    if (AD3.serpentTalk(this)) return;
    if (AD2.serpentInteract(this)) return;
    const t = this.target!, f = this.facing(), m = this.map, s = this.s;
    const n = this.npcAt(t) || this.npcAt(f);
    if (n) return this.talk(n);
    const a = this.animalAt(t) || this.animalAt(f);
    if (a) return this.petAnimal(a);
    if (this.tourists.length && TW3.touristTalk(this)) return;
    if (this.enemies.length && AD3.calmEnemy(this)) return;
    if (this.pet && Math.hypot(this.pet.x - (t.x * TS + 8), this.pet.y - 6 - (t.y * TS + 8)) < 16) return this.petPet();
    const cr = this.creatures.find((c) => Math.hypot(c.x - (t.x * TS + 8), c.y - 6 - (t.y * TS + 8)) < 16);
    if (cr) return this.talkCreature(cr);
    if (AD.owlPresent(this)) { const ow = m.spots.owl; if (ow && Math.abs(ow.x - t.x) <= 1 && Math.abs(ow.y - t.y) <= 1) return AD.owlRiddle(this); }
    const o = m.objAt(t.x, t.y) || m.objAt(f.x, f.y) || (() => { const pt = this.ptile(); const ob = m.objAt(pt.x, pt.y); return ob && !ob.solid ? ob : null; })();
    if (!o) {
      if (FISHABLE.has(m.get(t.x, t.y)) && m.kind !== 'ocean') this.ui.toast(this.has('rod') ? 'Select your fishing rod and press Space to cast.' : 'The water looks fishy. If only you had a rod...');
      return;
    }
    this.interactObj(o);
  }

  interactObj(o: Obj) {
    const s = this.s, m = this.map, d = o.data || {};
    const say = (t: string | string[]) => this.ui.dialog('', t);
    if (AD5.interact(this, o)) return;
    if (AD4.interact(this, o) || F5.tankInteract(this, o) || F5.wormInteract(this, o)) return;
    if (F4.interact(this, o) || AD3.interact(this, o)) return;
    if (F3.interact(this, o) || AD2.interact(this, o)) return;
    if (FP.interactFarmObject(this, o)) return;
    switch (o.kind) {
      case 'sign': return say(d.text);
      case 'cinema': return PR2.openCinema(this);
      case 'wstation': return F5.openStation(this);
      case 'toursign': return this.ui.toast(`Tour signpost no. ${d.n || '?'}. Guest-house visitors follow the signposts in order and review what they see nearby.`);
      case 'council': return this.ui.dialog('Town Council', 'The council podium. What would you like to do?', { choices: [{ label: '📜 Laws and votes', fn: () => TW4.openCouncil(this) }, { label: '🎪 Plan the town fête', fn: () => TW5.openFete(this) }, { label: '🌷 Plant flowers in the square', fn: () => TW5.giveFlowers(this) }, { label: 'Leave' }] });
      case 'zonepanel': return F6.openZones(this);
      case 'landgate': return F6.landGate(this, o);
      case 'horse': return F6.horseInteract(this, o);
      case 'eventtable': return F6.eventTable(this, o);
      case 'showboard': return F6.showBoard(this);
      case 'fetegame': return TW5.feteGame(this, d.game);
      case 'nmstall': this.ui.shopTab = 'buy'; return this.ui.openShop(d.shop);
      case 'newsstand': return TW3.openHerald(this);
      case 'lightlamp': if (AD3.lampInteract(this)) return; return say(s.flags.lampLit ? 'The great lamp burns bright, its beam sweeping the dark sea.' : 'The great lighthouse lamp, flickering weakly. It needs better fuel.');
      case 'projectboard': return TW.openProjects(this);
      case 'stall': return TW.openStall(this);
      case 'ballot': return TW.ballot(this);
      case 'bed': if (CO.isGuest(this)) return this.ui.toast('This is your friend\'s farm: the day ends when they go to bed.');
        return this.ui.dialog('', 'Go to bed for the night? (Your game will be saved.)', { choices: [{ label: 'Sleep', fn: () => { this.tutEvent('sleep'); this.newDay(false); } }, { label: 'Not yet' }] });
      case 'bin': {
        const h = this.held();
        if (h && ITEMS[h.id].sell > 0 && ITEMS[h.id].cat !== 'tool' && CO.isGuest(this)) {
          CO.guestShip(this, h.id, h.n, h.q); this.ui.toast(`Shipped ${h.n} ${itemName(h.id)} into your friend's bin.`); s.inv[s.slot] = null; this.ui.renderHotbar(); this.audio.sfx('coin'); return;
        }
        if (h && ITEMS[h.id].sell > 0 && ITEMS[h.id].cat !== 'tool') {
          const ex = s.bin.find((b) => b.id === h.id && (b.q || 0) === (h.q || 0)); if (ex) ex.n += h.n; else s.bin.push({ ...h });
          this.ui.toast(`Shipped ${h.n} ${h.q ? QUALITY_NAME[h.q] + ' ' : ''}${itemName(h.id)} (${this.sellPrice(h.id, h.q) * h.n}g)`, h.id);
          s.inv[s.slot] = null; this.ui.renderHotbar(); this.audio.sfx('coin'); this.tutEvent('ship'); return;
        }
        const tot = s.bin.reduce((a, b) => a + this.sellPrice(b.id, b.q) * b.n, 0);
        return say(`The shipping bin. ${s.bin.length ? `Inside: ${s.bin.map((b) => `${b.n} ${itemName(b.id)}`).join(', ')}, worth ${tot}g.` : "It's empty."} Hold an item and interact to ship it. Everything sells overnight.`);
      }
      case 'mailbox': if (TW4.postToPal(this)) return; return this.readMail();
      case 'crop': return void this.harvest(o);
      case 'forage': return this.pickup(o);
      case 'star': return this.pickup(o);
      case 'digspot': return this.ui.toast('Something is wriggling in the dirt. Try your hoe!');
      case 'chest': return this.openChest(o);
      case 'counter': return this.openShop(d.shop);
      case 'trough': return this.feed();
      case 'tree': return this.ui.toast(o.data?.t === 'palm' ? 'A palm tree. Use your axe to chop it.' : 'A sturdy tree. Use your axe for wood.');
      case 'rock': return this.ui.toast('A rock. Your pickaxe will make short work of it.');
      case 'boulder': return this.ui.toast('A huge boulder. You need a Copper pickaxe or better.');
      case 'stump': return this.ui.toast(o.data?.big ? 'A big old stump. Needs a Copper axe.' : 'A stump. Chop it with your axe.');
      case 'weed': return this.ui.toast('Weeds. Use your scythe.');
      case 'building': return this.interactBuilding(o);
      case 'fountain': return this.fountain();
      case 'statue': return this.statue();
      case 'board': return this.board();
      case 'mine_entrance': return this.elevator();
      case 'ladder': return this.descend();
      case 'ladder_up': return this.warpTo('mountain', 39, 6, 0, 'ladder');
      case 'boat': return this.boat(o);
      case 'divespot': return this.dive(o);
      case 'rope': return this.surface();
      case 'shrine': return this.shrine();
      case 'nest': return this.nest();
      case 'rune': return this.rune(o);
      case 'lightstone': return this.lightstone(o);
      case 'brazier': return this.brazier(o);
      case 'standing_stone': return say('A lone standing stone by the lake. The sun rises behind it every morning... from the east.');
      case 'furn':
        if (d.display) return say(`A display ${itemName(d.item)}. Bertram sells these.`);
        if (d.item === 'telescope' && m.id === 'house') return AD3.telescope(this, o);
        if ((d.item === 'jukebox' || d.item === 'radio') && m.id === 'house') return this.ui.dialog('', d.item === 'jukebox' ? 'Your jukebox, full of every tune you have heard.' : 'Your wireless radio, tuned to Radio Hollow.', { choices: [
          { label: d.item === 'jukebox' ? '🎶 Choose a tune' : '📻 Listen to the broadcast', fn: () => (d.item === 'jukebox' ? PR3.openJukebox(this) : PR3.openRadio(this)) },
          { label: 'Pick it up', fn: () => { m.remove(o); const k = s.furniture.findIndex((f) => f.x === o.x && f.y === o.y && f.id === d.item); if (k >= 0) s.furniture.splice(k, 1); this.addItem(d.item); } },
          { label: 'Leave it' }] });
        if (m.id === 'house') {
          m.remove(o); const k = s.furniture.findIndex((f) => f.x === o.x && f.y === o.y && f.id === d.item); if (k >= 0) s.furniture.splice(k, 1);
          this.addItem(d.item); return;
        }
        return;
      case 'lamp': return this.ui.toast(this.isNight() ? 'The lamp glows warmly.' : 'A lamp post. It comes on at dusk.');
      case 'fence': return;
      case 'ruin': return say('Crumbling stone ruins, older than anyone remembers. Something glints nearby.');
      case 'pedestal': return SZ.pedestal(this, d.i);
      case 'lectern': return SZ.donate(this);
      case 'sprinkler': case 'qsprinkler': case 'scarecrow': case 'gardenlamp':
        return this.ui.dialog('', `${itemName(d.item)}. Pick it up?`, { choices: [{ label: 'Pick up', fn: () => { m.remove(o); this.addItem(d.item); } }, { label: 'Leave it' }] });
      case 'decor': return this.decorInteract(o);
    }
  }

  decorInteract(o: Obj) {
    const d = o.data.d, s = this.s;
    if (d === 'libshelf') return TW.readBook(this, o.data.book || 0);
    if (d === 'bandstand') return this.ui.toast(TW.bandstandGig(this) ? 'Desmond is playing his heart out. Half the town is dancing. The other half is pretending not to.' : 'The town bandstand. Desmond plays here every Sunday evening.');
    if (d === 'pierpost') return this.ui.toast('All that is left of the old pier. The Town Projects board in the square could change that.');
    if (d === 'kelplight') return this.ui.toast('Glowing kelp, swaying in a current you cannot feel.');
    if (d === 'stove') return this.ui.openCooking();
    if (d === 'calendar') return this.ui.openCalendar();
    if (d === 'mirror') return this.ui.openWardrobe();
    const lines: Record<string, string> = {
      xmastree: 'The great Christmas tree. Someone has hung a tiny portrait of Founder Greeb near the top.', gifts: 'Presents! The tags say "Do not open until Christmas. This means you, Wren."',
      lanternpost: 'A paper lantern glows softly.', pumpkin: 'A grinning pumpkin.', bigegg: 'A giant painted egg. Nobody knows who makes these.', bunting: 'Colourful bunting flutters overhead.',
      bonfire: 'The bonfire crackles warmly. You feel all the worries of the season drift up with the sparks.', banner: 'FISHING DERBY! Biggest haul wins! (Squids do not count. Silas.)',
      judgetable: 'The judging table. Clem\'s pie sits in the place of honour, as it has for eleven years.', scarecrowdecor: 'A spooky scarecrow. It is wearing one of Mayor Bramble\'s hats.',
      bench: 'You sit for a moment and watch the world go by. Lovely.', well: 'You peer into the well. A small frog peers back. Neither of you says anything.',
      cow: 'Moo. (Farley\'s cow regards you with polite disinterest.)', umbrella: 'A beach umbrella. Someone has carved "G+?" into the pole.',
      crate: 'A crate of... more crates? No, just fish.', barrel: 'Smells like pickles. Or the sea. Or pickled sea.', hay: 'A bale of hay. Very bouncy.',
      shelf: 'Neatly stocked shelves.', bookcase: 'Books with titles like "Moustaches Through The Ages" and "A Mayor\'s Guide to Geese".', portrait: 'A portrait of Mayor Bramble, painted slightly higher than the one of Founder Greeb.',
      anvil: 'A heavy anvil, dented by years of hammering.', furnace: 'The furnace is roaring. Toasty!', oven: 'Something delicious is baking.', easel: 'A half-finished painting of the fountain. There are 47 more in the corner.',
      toys: 'A crayon drawing labelled "SECRET CREATURES. VERY REAL."', anchor: 'An old anchor. Rusty, proud.', wheel: "A ship's wheel. You give it a spin. Nothing happens, but it feels nautical.",
      cot: 'A neatly made clinic bed.', stove: 'Your stove. Cooking coming soon!', crystal: 'A glowing crystal hums softly.', kelp: 'Kelp sways gently.', wreck: 'A sunken boat. The name on the side reads "S.S. Probably Fine".',
      flowerbed: 'Mayor Bramble\'s flowerbeds, tended for the Tidiest Town judges who have never come.', nestbox: 'Cosy nesting boxes.', desk: 'A desk covered in speech drafts. One just says "GEESE: A WARNING".',
      cafetable: 'A little café table.', mat: 'A doormat. It says "WIPE YOUR BOOTS (please)".', window: 'Sunlight streams in.', bed2: 'Someone else\'s bed. Best not.', logs: 'Freshly cut logs.', bush: 'A bushy bush. Very bushy.', coralbig: 'Bright coral.', towel: 'A beach towel.', counter: 'Your kitchen counter.',
    };
    if (d === 'bench' && !s.flags.benchToday) { s.flags.benchToday = true; s.energy = Math.min(s.maxEnergy, s.energy + 10); }
    this.ui.toast(lines[d] || 'Nothing special.');
  }

  interactBuilding(o: Obj) {
    const d = o.data, s = this.s;
    if (d.farmB === 'pond') return this.fishPond();
    if (d.guesthouse) return TW3.openReviews(this);
    if (d.farmB === 'coop' && s.coopLvl === 0) return this.ui.dialog('', 'A ruined coop. Bertram at Oakhart Builds could repair it.');
    if (d.farmB === 'barn' && s.barnLvl === 0) return this.ui.dialog('', 'A ruined barn. One wall is held up entirely by a stubborn vine. Bertram could fix it.');
    if (d.locked) return this.ui.toast(['The door is locked. Someone inside is snoring.', 'Locked. A sign reads: "Gone fishing. Forever? Maybe."', 'Locked. You hear a cat judging you from inside.'][o.x % 3]);
    if (d.style === 'station') return this.ui.toast('The ticket office is closed. A note says: "Back in 5 mins." It is dated four years ago.');
    this.ui.toast('Walk through the door to enter.');
  }

  pickup(o: Obj) {
    const d = o.data; const m = this.map;
    if (d && ITEMS[d.item]?.cat === 'fish') this.s.fishCaught[d.item] = (this.s.fishCaught[d.item] || 0) + 1;
    if (o.kind === 'star') {
      m.remove(o); const n = Math.random() < 0.25 ? 2 : 1;
      this.addItem('stardust', n); this.s.stats.stars++; this.audio.sfx('star');
      this.spawnParticles(o.x * TS + 8, o.y * TS + 8, '#fff4a0', 16, 80);
      return;
    }
    if (d.decor) { this.ui.toast('These mushrooms are part of the ring. Best leave them.'); return; }
    m.remove(o);
    // animal produce quality follows how happy the animal is
    let q = d.q || 0;
    if (d.animal) { const a = this.s.animals.find((x) => x.id === d.animal); if (a) { a.produce = null; q = F4.glossyBoost(a, a.heart > 800 ? 2 : a.heart > 500 ? 1 : 0); } }
    this.addItem(d.item, d.count || 1, !!d.fest, q);
    if (d.diary !== undefined) TW5.readPage(this, d.diary);
    this.audio.sfx('pickup');
    if (d.item === 'pearl' || d.item === 'moon_pearl') this.addGossip('pearl');
    if (d.fest && this.mini?.kind === 'egg') { this.mini.count++; this.floater(o.x * TS + 8, o.y * TS, `${this.mini.count}!`, '#ff9ad0'); }
  }

  openChest(o: Obj) {
    const s = this.s, d = o.data;
    if (d.id === 'toolbox') return GD.openToolbox(this);
    if (s.flags['opened_' + d.id]) { this.ui.toast("It's empty."); return; }
    s.flags['opened_' + d.id] = true;
    this.audio.sfx('solve');
    for (const [id, n] of d.loot) this.addItem(id, n);
    if (d.id === 'underpants') { s.flags.underpantsFound = true; this.ui.dialog('', "Inside the chest: a pair of polka-dot underpants, folded with great dignity. These must be the Mayor's 'lucky ceremonial undergarments'..."); }
    if (d.id === 'grotto') this.ui.dialog('', 'You found a hidden stash! Glowing seeds that hum softly. A note reads: "Grow them in any season. Love, Grandpa Dunmore."');
  }

  readMail() {
    if (TW.readQueued(this)) return;
    const s = this.s; const f = s.flags;
    const letters: [string, () => boolean, string, () => void][] = [
      ['welcome', () => true, "Dear {player},\n\nWelcome to Driftwood Hollow! Enclosed please find 250g from the Community Welcome Fund. (The fund is me. I am the fund.)\n\n— Mayor Bramble", () => { s.gold += 250; }],
      ['goldie', () => s.day >= 3 || s.season > 0, "Oi, new farmer!\nCome find me on the beach. Can't have a neighbour who doesn't fish.\n— Goldie", () => {}],
      ['bertram', () => s.day >= 4 || s.season > 0, "Farmer,\nThat coop of yours is a disgrace. Bring wood, stone and coin up the mountain and I'll fix it. Barn too.\n— Bertram Oakhart\n(P.S. I also build furniture. Sit on something.)", () => {}],
      ['silas', () => s.day >= 6 || s.season > 0, "ARR! BOATS! DIVE GEAR! ADVENTURE!\nBarnacle Bait & Boats, on the beach. Islands await!\n— Captain Silas\n(Worms also available.)", () => {}],
      ['wren', () => s.day >= 8 || s.season > 0, "DEAR ASSISTANT CREATURE HUNTER,\nI have NEW EVIDENCE. Come find me. Bring snacks.\n— Wren (age 9)", () => {}],
      ['hob', () => s.mineDeepest >= 5, "Heard you've been down the mines. Good on you. Mind the dust puffs. And if you see my old lantern, it's not in the mines. It's somewhere else. I forget where.\n— Hob", () => {}],
    ];
    for (const [k, cond, text, fx] of letters) if (!f['mail_' + k] && cond()) { f['mail_' + k] = true; fx(); this.audio.sfx('pickup'); return this.ui.dialog('Mail', text); }
    const junk = ['Just a flyer: "GOOSE AWARENESS WEEK. Know the signs. Honk if you\'re worried."', 'A catalogue for "Ellis Original Fountain Paintings, Volumes 1-48".', 'A postcard from someone called "Uncle Rodney". You don\'t have an Uncle Rodney.', 'Empty. A spider has moved in. You decide to let it stay.', 'A coupon for one free scone at the Kettle & Crumb. It expired in 1987.'];
    this.ui.dialog('Mail', junk[(s.day + s.season) % junk.length]);
  }

  // ======================= SHOPS =======================
  openShop(id: string) {
    const shop = SHOPS[id]; const s = this.s;
    const keeper = this.npc(shop.keeper);
    if (keeper.map !== this.map.id || s.time < shop.open || s.time >= shop.close) {
      const h = (t: number) => `${Math.floor(t / 60) % 12 || 12}${t % 60 ? ':' + String(t % 60).padStart(2, '0') : ''}${t < 720 ? 'am' : 'pm'}`;
      return this.ui.dialog('', `${shop.name} is closed right now. Open ${h(shop.open)} – ${h(shop.close)}${keeper.map !== this.map.id && s.time >= shop.open && s.time < shop.close ? ` (when ${keeper.def.name} is here)` : ''}.`);
    }
    this.ui.dialog(keeper.def.name, shop.greet, { portrait: portraitURL(keeper.def.look, keeper.def.id), hearts: hearts(s.rel[keeper.def.id].pts), choices: [{ label: 'Shop', fn: () => { this.ui.shopTab = 'buy'; this.ui.openShop(id); } }, { label: 'Chat', fn: () => this.talk(keeper) }, { label: 'Leave' }] });
  }

  buyEntry(e: Entry, qty: number) {
    const s = this.s;
    switch (e.kind) {
      case 'item': {
        const tot = e.price * qty; if (s.gold < tot) { qty = Math.floor(s.gold / e.price); if (!qty) return; }
        if (ITEMS[e.id].cat === 'tool') { if (this.has(e.id)) { this.ui.toast('You already have one.'); return; } qty = 1; }
        s.gold -= e.price * qty; this.addItem(e.id, qty, true); this.audio.sfx('buy'); TW3.onBuy(this, this.ui.shopId); this.ui.toast(`Bought ${qty} ${itemName(e.id)}`, e.id); return;
      }
      case 'upgrade': {
        const lvl = s.tools[e.tool] || 0; const u = TOOL_UPGRADES[lvl];
        if (!u || s.gold < u.gold || this.count(u.ore) < 5) return;
        s.gold -= u.gold; this.removeItem(u.ore, 5); s.tools[e.tool] = lvl + 1;
        if (e.tool === 'sword') ITEMS.sword.name = 'Sword';
        this.audio.sfx('solve');
        this.ui.toast(`Your ${this.itemLabel(e.tool)} is ready!`, e.tool);
        if (e.tool === 'can') s.flags.water = FP.canCapacity(lvl + 1);
        return;
      }
      case 'make': {
        if (s.gold < e.gold || !e.mats.every(([id, n]) => this.count(id) >= n)) return;
        s.gold -= e.gold; for (const [id, n] of e.mats) this.removeItem(id, n);
        this.addItem(e.id, 1); this.audio.sfx('craft');
        this.ui.toast(`Bertram: "One ${itemName(e.id)}, built to last. Pop it somewhere sunny on your farm."`);
        return;
      }
      case 'build': {
        const cur = this.buildLevel(e.what); const L = BUILDS[e.what].levels[e.what === 'house' ? cur + 1 : cur];
        if (!L || s.gold < L.gold || !L.mats.every(([id, n]) => this.count(id) >= n)) return;
        s.gold -= L.gold; for (const [id, n] of L.mats) this.removeItem(id, n);
        s.pending.push({ what: e.what, days: 2 }); this.audio.sfx('buy');
        this.ui.toast(`Bertram: "Right! I'll have your ${BUILDS[e.what].name.toLowerCase()} done in 2 days."`);
        return;
      }
      case 'animal': {
        const a = ANIMALS[e.type]; if (s.gold < a.price) return;
        s.gold -= a.price;
        const name = ANIMAL_NAMES[(s.nextAnimalId * 7 + s.day) % ANIMAL_NAMES.length];
        s.animals.push({ id: s.nextAnimalId++, type: e.type, name, home: a.home, heart: 200, fed: false, pet: false, produce: null, days: 0 });
        this.world.invalidate(a.home); this.audio.sfx('buy');
        this.ui.toast(`${name} the ${a.name.toLowerCase()} is waiting in your ${a.home}!`);
        return;
      }
      case 'pet': {
        if (s.pet || s.gold < 500) return;
        s.gold -= 500;
        this.ui.prompt(`What will you name your ${e.type}?`, e.type === 'cat' ? 'Mittens' : 'Biscuit', (v) => {
          const name = (v || (e.type === 'cat' ? 'Mittens' : 'Biscuit')).slice(0, 14);
          s.pet = { type: e.type, name, heart: 0, pet: false };
          this.ui.toast(`${name} will be waiting at your farm!`); this.audio.sfx('heart');
        });
        return;
      }
      case 'unique': {
        if (e.id === 'farmhand') {
          if (s.flags.farmhand) { s.flags.farmhand = false; this.ui.toast('You let Gus go. He tips his hat: "Call me if you need me, boss."'); return; }
          if (s.gold < e.price) return;
          s.gold -= e.price; s.flags.farmhand = true; this.audio.sfx('solve');
          this.ui.dialog('Bertram', ["Gus! Get in here. This farmer's hiring.", "*A tall, quiet fellow in a straw hat nods at you.* Gus. I'll water your crops every morning and pull a few weeds. 300g a week, paid Mondays. I start tomorrow."], { portrait: '_' });
          return;
        }
        if (s.gold < e.price) return;
        if (e.id === 'boat' && !s.boat) { s.boat = true; this.ui.toast('Your sailboat is moored at the end of the beach dock!'); }
        else if (e.id === 'divegear' && !s.diveGear) { s.diveGear = true; this.ui.toast('Diving gear acquired! Look for bubbles in the water.'); }
        else if (e.id === 'horse' && !s.flags.horse) { if (!F6.buyHorse(this)) return; }
        else if (e.id === 'hull' && s.flags.sub && !s.flags.hull) { s.flags.hull = true; this.ui.toast('🛡️ Reinforced hull fitted. The very bottom of the trench is within reach.'); }
        else if (e.id.startsWith('land_') && F6.buyLand(this, e.id.slice(5))) { /* bought */ }
        else if (e.id === 'sub' && !s.flags.sub && s.flags.kingdomCrown) { s.flags.sub = true; this.ui.toast('🚢 Your submarine waits at the edge of the deep trench, below the underwater kingdom.'); }
        else if (e.id === 'sanctuary' && !s.flags.sanctuary) { s.flags.sanctuary = true; s.flags.sanct = s.flags.sanct || {}; for (const [type, c] of Object.entries(s.codex || {})) if ((c as any).calmed && ['puff', 'crab', 'shard', 'wisp'].includes(type)) s.flags.sanct[type] = Math.min(3, (c as any).calmed); this.ui.toast('🏞️ Bertram fences off a sanctuary on Mount Hollow. Monsters you calm will move in (it opens tomorrow).'); }
        else if (e.id === 'backpack' && s.invSize < 36) { s.invSize = 36; this.ui.toast('Backpack upgraded to 36 slots!'); }
        else if (e.id === 'beekit' && !s.flags.beekeeping && hearts(s.rel.farley.pts) >= 3) {
          s.flags.beekeeping = true;
          this.ui.dialog('Farley', ["Beekeeping, eh? Good choice. Bees are like cows, only smaller, angrier and more productive.", "Here's the kit: smoker, veil, a starter colony and my old notes. Take some wood up to Bertram and he'll build you proper Bee Houses. Plant flowers nearby for the best honey."], { portrait: '_' });
        }
        else return;
        s.gold -= e.price; this.audio.sfx('solve'); return;
      }
    }
  }
  sellSlot(i: number, n: number) {
    const st = this.s.inv[i]; if (!st) return;
    n = Math.min(n, st.n); const g = this.sellPrice(st.id, st.q) * n;
    st.n -= n; if (st.n <= 0) this.s.inv[i] = null;
    this.s.gold += g; this.s.stats.earned += g; this.audio.sfx('coin');
  }

  // ======================= NPCS =======================
  scheduleTarget(n: Npc): string {
    const s = this.s; const r = s.rel[n.def.id];
    if (n.def.id.startsWith('child_')) { const idx = s.children.findIndex((c) => c.id === n.def.id); return ST.childSchedule(this, s.children[idx], idx); }
    if (n.def.id === 'bramble' && s.flags.intro) return 'station:arrive';
    if (n.def.id === 'gus' && !s.flags.farmhand) return 'away';
    const fest = SZ.festScheduleTarget(this, n);
    if (fest) return fest;
    const party = TW4.partySchedule(this, n.def.id); if (party) return party;
    const ev = F6.eventSchedule(this, n.def.id) || TW5.feteSchedule(this, n.def.id) || TW5.newcomerSchedule(this, n.def.id); if (ev) return ev;
    if (!r) return n.def.schedule[0].at;
    const lifeAt = TW3.lifeSchedule(this, n.def.id); if (lifeAt) return lifeAt;
    if (n.def.days && !n.def.days.includes((s.day - 1) % 7)) return 'away';
    const visit = F3.visitTarget(this, n.def.id); if (visit) return visit;
    const tw = TW.townSchedule(this, n.def.id); if (tw) return tw;
    // the Barnacle Brothers' reunion gig on the beach
    const band = s.stories.band;
    if (band && band.step === 3 && absDay(s) - band.day >= 1 && s.time >= 1080) { if (n.def.id === 'desmond') return 'beach:band'; if (n.def.id === 'silas') return 'beach:band2'; }
    if (r.married) { if (s.time < 540 || s.time >= 1080) return 'house:spouse'; }
    let at = n.def.schedule[0].at;
    for (const e of n.def.schedule) if (s.time >= e.t) at = e.at;
    if ((s.weather === 'rain' || s.weather === 'storm') && /^(beach|forest|mountain):/.test(at) && n.def.id !== 'goldie') at = n.def.schedule.find((e) => /:(in|back|home|counter)$/.test(e.at))?.at || at;
    return at;
  }

  updateNpc(n: Npc, dt: number) {
    if (n.freeze > 0 && !n.path.length) { n.freeze -= dt; n.moving = false; return; }
    const key = n.freeze > 0 ? n.targetKey : this.scheduleTarget(n);
    if (key !== n.targetKey) {
      n.targetKey = key;
      if (key === 'away') { n.map = 'away'; n.path = []; return; }
      const sp = this.world.spot(key);
      if (sp) {
        if (sp.map !== n.map || n.map !== this.map.id) n.place(sp.map, sp.x, sp.y);
        else { const path = findPath(this.map, n.tx, n.ty, sp.x, sp.y); if (path) n.path = path; else n.place(sp.map, sp.x, sp.y); }
      }
    }
    if (n.path.length) {
      const nx = n.path[0].x * TS + 8, ny = n.path[0].y * TS + 14;
      const dx = nx - n.x, dy = ny - n.y, d = Math.hypot(dx, dy);
      const sp = 40 * dt;
      if (d <= sp) { n.x = nx; n.y = ny; n.path.shift(); }
      else { n.x += (dx / d) * sp; n.y += (dy / d) * sp; n.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0; }
      n.anim += dt * 7; n.frame = Math.floor(n.anim) % 4; n.moving = true;
    } else {
      n.moving = false; n.frame = 0;
      if (n.map === this.map.id) {
        const d = Math.hypot(n.x - this.player.x, n.y - this.player.y);
        if (!n.emote && /:(in|in2|in3|home|home2|home3|back|back2|back3|child0|child1)$/.test(n.targetKey) && this.s.time >= 1320) n.emote = { type: 'zzz', t: 3 };
        if (d < 40) { const dx = this.player.x - n.x, dy = this.player.y - n.y; n.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0; }
        else if (/counter/.test(n.targetKey)) n.dir = 0;
      }
    }
  }

  addPts(id: string, n: number) {
    const r = this.s.rel[id]; if (!r || !NPC_BY_ID[id]) return;
    const cap = NPC_BY_ID[id].romance && !r.dating && !r.married ? 2249 : 2500;
    const before = hearts(r.pts);
    if (n > 0 && SZ.todayFest(this)?.id === 'newyear') n = Math.round(n * 1.5);
    r.pts = Math.max(0, Math.min(cap, r.pts + n));
    const after = hearts(r.pts);
    if (after > before) { this.ui.toast(`${NPC_BY_ID[id].name}: ${'♥'.repeat(after)} (${after} hearts)`); this.audio.sfx('heart'); }
    if (cap === 2249 && r.pts >= 2249 && !this.s.flags['capTold_' + id]) { this.s.flags['capTold_' + id] = true; this.ui.toast(`You're close with ${NPC_BY_ID[id].name}. A Moonpetal Bouquet might change things...`); }
  }

  talk(n: Npc) {
    const s = this.s, def = n.def, r = s.rel[def.id];
    n.freeze = 2.5;
    const dx = this.player.x - n.x, dy = this.player.y - n.y; n.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0;
    const pages: string[] = [];
    let after: (() => void) | null = null;
    let heartEvent = false;
    const fest = SZ.festActive(this);
    if (r.met && fest && n.map === fest.map && SZ.festivalTalk(this, n, fest)) return;
    if (r.met && F4.fairTalk(this, def.id)) return;
    if (r.met && TW3.cafeTalk(this, n)) return;
    if (r.met && TW3.lifeTalk(this, n)) return;
    if (r.met && (TW5.weddingTalk(this, n) || TW5.hobbyTalk(this, n) || F6.gallopTalk(this, def.id))) return;
    if (r.met && !r.talked) TW5.campaignHeard(this, def.id);
    if (r.met && (TW4.briarTalk(this, n) || TW4.partyTalk(this, n) || TW4.partyOffer(this, n) || TW4.schoolEventTalk(this, n) || TW4.penpalOffer(this, n))) return;
    if (def.id === 'bramble' && r.met && TW4.tradeTalk(this, 'bramble')) return;
    if (def.id === 'mortimer' && r.met && AD3.fossilTalk(this)) return;
    if (r.met && n.targetKey === 'farm:visit' && F3.visitTalk(this, def.id)) { if (!r.talked) r.talked = true; return; }
    if (r.met && ST.storyTalk(this, n)) { if (!r.talked) { r.talked = true; this.addPts(def.id, 20); } return; }
    if (def.id === 'mortimer' && r.met && AD.identifyRelic(this)) return;
    if (r.met && AC.modEventTalk(this, def.id)) { if (!r.talked) { r.talked = true; this.addPts(def.id, 20); } return; }
    // spouse asks about starting a family; babies get named
    if (r.married && s.flags.askChild) {
      s.flags.askChild = false;
      return this.ui.dialog(def.name, ["[blush] {player}... I've been thinking. Our home feels so full of love. Have you ever thought about... a little one? We could adopt, or... well. A child, here, on the farm?"], { portrait: '_', choices: [
        { label: 'Yes! Let\'s grow our family.', fn: () => { s.flags.babyDue = absDay(s) + 14; this.ui.dialog(def.name, "[happy] Really?! Oh, {player}! In two weeks, our family grows. I'll start knitting tiny socks. Ellis will want the odd ones."); this.addPts(def.id, 200); } },
        { label: 'Not yet. Maybe someday.', fn: () => this.ui.dialog(def.name, "That's alright. There's no hurry. I'm happy with just us.") },
      ] });
    }
    if (def.id.startsWith('child_')) {
      const c = s.children.find((x) => x.id === def.id);
      if (c && !TW3.isGrown(s, c) && TW4.homeworkTalk(this, c, def.name)) { if (!r.talked) { r.talked = true; this.addPts(def.id, 20); } return; }
      if (c && TW3.grownTalk(this, c, def.name)) { if (!r.talked) { r.talked = true; this.addPts(def.id, 20); } return; }
      if (c && TW.childTalk(this, c, def.name)) { if (!r.talked) { r.talked = true; this.addPts(def.id, 20); } return; }
      const lines = c?.stage === 'toddler' ? ['*giggles and grabs your nose*', 'Ba! Ba-ba! *points at a beetle*', '*does a wobbly little dance*'] : def.lines[0];
      if (!r.talked) { r.talked = true; this.addPts(def.id, 20); }
      return this.ui.dialog(def.name, lines[Math.floor(Math.random() * lines.length)], { portrait: '_', hearts: hearts(r.pts), sub: 'Your child' });
    }
    if (r.met && SZ.isBirthday(this, def.id) && !r.talked) pages.push(`It's my birthday today! ${r.giftToday ? 'And you already gave me a present!' : 'Not that I\'m hinting. I am hinting.'}`);
    if (!r.met) {
      r.met = true; pages.push(def.intro);
      if (def.id === 'goldie' && !this.has('rod')) after = () => this.addItem('rod');
      if (def.id === 'hob' && !this.has('sword')) after = () => this.addItem('sword');
    } else {
      const hh = hearts(r.pts);
      const camp = !r.talked ? TW.campaignLine(this, def.id) : null;
      const life = !r.talked ? TW3.lifeLine(this, def.id) || TW4.lobbyLine(this, def.id) || PR4.postcardLine(this, def.id) || TW5.hobbyLine(this, def.id) : null;
      const evKey = Object.keys(def.events || {}).map(Number).find((k) => hh >= k && !r.events.includes(k));
      if (evKey !== undefined) {
        r.events.push(evKey); pages.push(def.events![evKey]); heartEvent = true; PR3.heard(this, 'npc:' + def.id);
        const reward = SZ.EVENT_REWARDS[`${def.id}:${evKey}`];
        // heart events get the villager's own little theme tune and a heart bubble
        this.audio.villagerTheme(def.id); n.emote = { type: 'heart', t: 4 };
        after = () => { this.audio.clearOverride(); this.updateMusic(true); reward?.(this); };
        if (def.id === 'bramble' && evKey === 3) s.flags.underpantsQuest = true;
        if (def.id === 'ellis' && evKey === 4) s.flags.hint_mossling = true;
        if (def.id === 'goldie' && evKey === 4) s.flags.grottoHint = s.flags.grottoHint;
      } else if (def.id === 'bramble' && this.has('underpants')) {
        this.removeItem('underpants'); s.flags.underpantsReturned = true;
        pages.push("Is that... ARE THOSE...? *snatches them and glances around wildly* Thank you, {player}. You have saved this town's dignity. Mostly mine. Please accept 1,500g and my eternal silence on the matter.");
        after = () => { s.gold += 1500; this.addPts('bramble', 300); this.audio.sfx('coin'); };
      } else if (def.id === 'hob' && this.has('lantern')) {
        this.removeItem('lantern'); s.flags.lanternReturned = true;
        pages.push("My lantern! By my beard! Under the lone stone, eh? I KNEW it was somewhere. Here, take my old miner's charm. It'll keep you on your feet down there.");
        after = () => { s.maxHp += 25; s.hp = s.maxHp; this.addPts('hob', 300); this.ui.toast("Max health +25! (Miner's Charm)"); this.audio.sfx('solve'); };
      } else if (def.id === 'hob' && !s.flags.lanternQuest && r.pts >= 40) {
        s.flags.lanternQuest = true;
        pages.push("Say, you've got young eyes. Years ago I buried my old lantern. Under the lone stone by the lake, on the sunrise side, I think. Never could find it again. Bring it back and I'll make it worth your while.");
      } else if (def.id === 'wren' && !r.talked) {
        const next = Object.keys(CREATURES).find((c) => !s.creatures[c] && !s.flags['hint_' + c]);
        if (next) { s.flags['hint_' + next] = true; pages.push(CREATURE_HINTS[next]); pages.push("I wrote it in your journal. Press J! Assistants have to check their journal."); }
        else { const found = Object.keys(CREATURES).filter((c) => s.creatures[c]).length; pages.push(found === Object.keys(CREATURES).length ? "You found ALL the secret creatures?! You're the best creature hunter EVER. After me." : `You've found ${found} creatures! Keep looking! Check your journal for my clues!`); }
      } else if (def.id === 'ellis' && !s.flags.grottoHint && r.pts >= 300) {
        s.flags.grottoHint = true;
        pages.push("I was painting the waterfall in the forest and noticed the rock to its right looks... painted. Like a stage set. I didn't investigate. I'm an artist, not an investigator.");
      } else if (life) {
        pages.push(life);
      } else if (camp) {
        pages.push(camp);
      } else if (!r.talked && ST.gossipLine(this, def.id)) {
        pages.push(s.flags._lastGossip);
      } else {
        let pool = def.lines[Math.min(3, Math.floor(hh / 3))];
        if (!pool.length) pool = def.lines[0];
        if ((s.weather === 'rain' || s.weather === 'storm') && def.rain) pool = pool.concat(def.rain);
        if (r.married && def.spouse) pool = def.spouse;
        else if (r.dating && def.dating) pool = pool.concat(def.dating);
        const idx = r.talked ? Math.floor(Math.random() * pool.length) : (absDay(s) + def.id.length) % pool.length;
        pages.push(pool[idx]);
      }
    }
    if (!r.talked) { r.talked = true; this.addPts(def.id, 20); }
    this.ui.dialog(def.name, pages, { portrait: portraitURL(def.look, def.id), hearts: hearts(r.pts), sub: def.title, closeup: heartEvent, onClose: () => { n.freeze = 0.6; after?.(); } });
  }

  giftFacing() {
    const n = this.npcAt(this.target!) || this.npcAt(this.facing());
    const h = this.held();
    if (!n) { this.ui.toast('Face a villager and press G to give them the item you are holding.'); return; }
    if (!h || ITEMS[h.id].cat === 'tool') { this.ui.toast('Hold the item you want to give, then press G.'); return; }
    this.gift(n, h.id);
  }

  gift(n: Npc, id: string) {
    const s = this.s, def = n.def, r = s.rel[def.id];
    const pd = { portrait: portraitURL(def.look, def.id), hearts: hearts(r.pts), sub: def.title };
    n.freeze = 2.5;
    if (!r.met) { this.talk(n); return; }
    if (id === 'bouquet') {
      if (!def.romance) return this.ui.dialog(def.name, "That's very sweet, but... no. No no. Flattered though!", pd);
      if (r.dating || r.married) return this.ui.dialog(def.name, "We're already together, silly. I'll keep it anyway.", pd);
      if (Object.values(s.rel).some((x) => x.dating || x.married)) return this.ui.dialog(def.name, "Aren't you already seeing someone? I'm not THAT kind of villager.", pd);
      if (hearts(r.pts) < 8) return this.ui.dialog(def.name, "Oh! I... I think it's a bit soon for that. Let's get to know each other better first.", pd);
      this.removeItem('bouquet'); r.dating = true; this.audio.sfx('heart');
      this.spawnParticles(n.x, n.y - 20, '#ff8ab0', 20, 60);
      return this.ui.dialog(def.name, [`For me? ...Yes. YES. I'd love to be more than friends, {player}.`, `You're now dating ${def.name}! ♥`], pd);
    }
    if (id === 'locket') {
      if (!r.dating) return this.ui.dialog(def.name, r.married ? "We're already married, you goof. I love it though." : "A locket? That's... a big step. Let's start smaller.", pd);
      if (hearts(r.pts) < 10) return this.ui.dialog(def.name, "I love spending time with you... but I'm not quite ready for forever. Soon?", pd);
      if (s.houseLvl < 1) return this.ui.dialog(def.name, "YES! A thousand times yes! ...But where would I sleep? Your cabin barely fits YOU. Upgrade the house with Bertram first, love.", pd);
      this.removeItem('locket'); s.weddingDay = absDay(s) + 3; s.spouse = def.id; this.audio.sfx('solve');
      this.spawnParticles(n.x, n.y - 20, '#ffd040', 30, 80);
      return this.ui.dialog(def.name, [`*gasps* {player}... Yes! YES! Of course I'll marry you!`, `The wedding will be in 3 days. The whole town will come. Mayor Bramble has already started writing a speech.`], pd);
    }
    if (SZ.santaGift(this, n, id)) return;
    const ctx = SZ.giftContext(this, n);
    if (r.giftToday) return this.ui.dialog(def.name, "You've already given me something today. You're sweet, though.", pd);
    if (r.gifts >= 2 && !r.married && !ctx.noLimit) return this.ui.dialog(def.name, "You've given me plenty this week! Save some for yourself.", pd);
    // quest delivery handled at board
    let tier: 'love' | 'like' | 'meh' | 'hate' = 'meh';
    if (def.loves.includes(id) || (GIFT_UNIVERSAL_LOVE.includes(id) && !def.hates.includes(id))) tier = 'love';
    else if (def.hates.includes(id) || (GIFT_UNIVERSAL_HATE.includes(id) && !def.loves.includes(id) && !def.likes.includes(id))) tier = 'hate';
    else if (def.likes.includes(id)) tier = 'like';
    if (id === 'chocolates' && def.romance && tier !== 'hate') tier = 'love';
    const gq = this.held()?.id === id ? this.held()?.q || 0 : 0;
    this.removeItem(id, 1); r.giftToday = true; if (!ctx.noLimit) r.gifts++;
    if (tier === 'love' || tier === 'like') s.flags[`gk_${def.id}_${id}`] = true;
    const base = { love: 80, like: 45, meh: 20, hate: -40 }[tier];
    this.addPts(def.id, base > 0 ? (base + gq * 12) * ctx.mult : base);
    TW3.onGift(this, def.id, id);
    n.emote = { type: tier === 'love' ? 'heart' : tier === 'like' ? 'happy' : tier === 'hate' ? 'anger' : 'note', t: 2.5 };
    this.audio.sfx(tier === 'hate' ? 'wrong' : 'heart');
    if (tier === 'love' || ctx.birthday) this.spawnParticles(n.x, n.y - 20, '#ff6a8a', 12, 50);
    const extra = SZ.todayFest(this)?.id === 'valentine' && base > 0 ? (def.romance ? " Happy Valentine's Day, {player}." : " Happy Valentine's!") : '';
    this.ui.dialog(def.name, (ctx.birthday ? BIRTHDAY_LINES[tier] : def.react[tier]) + extra, { ...pd, hearts: hearts(r.pts) });
  }

  // ======================= ANIMALS / PETS / CREATURES =======================
  spawnAnimals(home: string) {
    const m = this.map; const r = new RNG(this.time * 1000);
    for (const a of this.s.animals.filter((x) => x.home === home)) {
      for (let t = 0; t < 50; t++) {
        const x = r.int(2, m.w - 3), y = r.int(4, m.h - 3);
        if (m.free(x, y)) { this.animals.push({ a, x: x * TS + 8, y: y * TS + 14, dir: r.int(0, 3), frame: 0, anim: 0, tx: x, ty: y, wait: r.range(0.5, 3) }); break; }
      }
    }
  }
  updateAnimals(dt: number) {
    for (const a of this.animals) {
      const gx = a.tx * TS + 8, gy = a.ty * TS + 14;
      const dx = gx - a.x, dy = gy - a.y, d = Math.hypot(dx, dy);
      if (d > 1) { a.x += (dx / d) * 18 * dt; a.y += (dy / d) * 18 * dt; a.anim += dt * 6; a.frame = Math.floor(a.anim) % 2; if (Math.abs(dx) > 0.5) a.dir = dx < 0 ? 1 : 2; continue; }
      a.wait -= dt;
      if (a.wait <= 0) {
        a.wait = 1 + Math.random() * 4;
        const [ddx, ddy] = DV[Math.floor(Math.random() * 4)];
        if (this.map.free(a.tx + ddx, a.ty + ddy) && a.ty + ddy >= 3) { a.tx += ddx; a.ty += ddy; }
      }
    }
  }
  petAnimal(a: AnimalEnt) {
    const h = this.held();
    if (h && (h.id === 'pail' || h.id === 'shears')) return this.useTool(h.id);
    const s = a.a;
    if (s.pet && F6.animalOptions(this, s)) return;
    const def = ANIMALS[s.type];
    if (!s.pet) { s.pet = true; s.heart = Math.min(1000, s.heart + 15); this.spawnParticles(a.x, a.y - 14, '#ff6a8a', 6, 30); this.audio.sfx(s.type === 'cow' || s.type === 'goat' ? 'moo' : 'cluck'); }
    const mood = s.heart > 700 ? 'adores you' : s.heart > 400 ? 'is happy' : s.heart > 150 ? 'is content' : 'seems grumpy';
    this.ui.toast(`${s.name} the ${def.name.toLowerCase()} ${mood}. ${s.fed ? 'Fed ✓' : 'Hungry! (needs hay in a trough)'}${s.produce && def.tool ? ` · Ready for the ${itemName(def.tool).toLowerCase()}!` : ''}`);
  }
  feed() {
    const m = this.map; const s = this.s;
    if (m.id !== 'coop' && m.id !== 'barn') return;
    const unfed = s.animals.filter((a) => a.home === m.id && !a.fed);
    if (!unfed.length) { this.ui.toast(s.animals.some((a) => a.home === m.id) ? 'Everyone has been fed today.' : 'No animals live here yet. Visit Farley at Meadowlark Ranch.'); return; }
    const hay = this.count('hay');
    if (!hay) { this.ui.toast('You need hay. Buy it from Farley or Pippa, or cut grass with a scythe once you have a barn.'); return; }
    const k = Math.min(hay, unfed.length);
    for (let i = 0; i < k; i++) unfed[i].fed = true;
    this.removeItem('hay', k); this.audio.sfx('harvest');
    const fed = s.animals.filter((a) => a.home === m.id && a.fed).length;
    for (const o of m.objs) if (o.kind === 'trough') o.data.hay = o.data.i < fed;
    this.ui.toast(`Fed ${k} animal${k > 1 ? 's' : ''}.`);
  }
  updatePet(dt: number) {
    const p = this.pet; if (!p) return;
    const d = Math.hypot(this.player.x - p.x, this.player.y - p.y);
    if (d > 28) {
      const dx = this.player.x - p.x, dy = this.player.y - p.y;
      const sp = d > 120 ? 120 : 60;
      const nx = p.x + (dx / d) * sp * dt, ny = p.y + (dy / d) * sp * dt;
      if (!this.collides(nx, p.y, 3) || d > 200) p.x = nx; if (!this.collides(p.x, ny, 3) || d > 200) p.y = ny;
      p.dir = dx < 0 ? 1 : 2; p.anim += dt * 8; p.frame = Math.floor(p.anim) % 2;
    } else p.frame = 0;
  }
  petPet() {
    const pt = this.s.pet!;
    if (!pt.pet) { pt.pet = true; pt.heart += 10; this.audio.sfx(pt.type === 'cat' ? 'meow' : 'bark'); this.spawnParticles(this.pet!.x, this.pet!.y - 14, '#ff6a8a', 8, 30); }
    this.ui.toast(pt.type === 'cat' ? `${pt.name} purrs and headbutts your hand.` : `${pt.name} wags so hard their whole body wags.`);
  }
  spawnFarmCreatures() {
    const m = this.map; const r = new RNG(this.s.day * 17);
    for (const id of Object.keys(this.s.creatures)) {
      if (!this.s.creatures[id]) continue;
      for (let t = 0; t < 60; t++) {
        const x = r.int(20, 48), y = r.int(12, 30);
        if (m.free(x, y)) { this.creatures.push({ id, x: x * TS + 8, y: y * TS + 14, tx: x, ty: y, wait: 2 }); break; }
      }
    }
  }
  updateCreatures(dt: number) {
    for (const c of this.creatures) {
      const gx = c.tx * TS + 8, gy = c.ty * TS + 14, dx = gx - c.x, dy = gy - c.y, d = Math.hypot(dx, dy);
      if (d > 1) { c.x += (dx / d) * 14 * dt; c.y += (dy / d) * 14 * dt; continue; }
      c.wait -= dt;
      if (c.wait <= 0) { c.wait = 2 + Math.random() * 5; const [a, b] = DV[Math.floor(Math.random() * 4)]; if (this.map.free(c.tx + a, c.ty + b)) { c.tx += a; c.ty += b; } }
      if (c.id === 'starfinch' || c.id === 'sprite' || c.id === 'mossling') if (Math.random() < dt * 2) this.particles.push({ x: c.x + (Math.random() - 0.5) * 8, y: c.y - 10, vx: 0, vy: -8, life: 1, max: 1, col: c.id === 'mossling' ? '#9ae07a' : '#fff4a0', size: 1, grav: 0 });
    }
  }
  talkCreature(c: CreatureEnt) {
    const info = CREATURES[c.id];
    if (!this.s.creatures[c.id]) return this.befriend(c.id);
    const lines: Record<string, string> = { mossling: '*The Mossling wiggles happily. Tiny flowers bloom where it sits.*', tidepup: '*The Tidepup does a little flipper clap and sprays a fine mist over the crops.*', emberbeetle: '*The Emberbeetle glows warmly. The soil around it steams gently.*', starfinch: '*The Starfinch sings a twinkling song. The crops seem to shine.*', sprite: '*The Isle Sprite loops around your head, giggling like wind chimes.*' };
    this.ui.dialog(info.name, [lines[c.id], `(${info.perk})`], { portrait: creaturePortraitURL(c.id) });
  }

  befriend(id: string) {
    const s = this.s; if (s.creatures[id]) return;
    s.creatures[id] = true;
    this.audio.sfx('solve');
    const p = this.player;
    this.spawnParticles(p.x, p.y - 20, '#fff4a0', 30, 90);
    const t = this.facing();
    const ent: CreatureEnt = { id, x: t.x * TS + 8, y: t.y * TS + 14, tx: t.x, ty: t.y, wait: 99 };
    this.creatures.push(ent); this.map.meta.tempCreature = ent;
    const info = CREATURES[id];
    const intro: Record<string, string> = {
      mossling: 'As the last stone lights up, the mushroom ring glows green. A small mossy creature hops out from beneath the moss, blinks at you twice, and sneezes a dandelion seed.',
      tidepup: 'The rainbow shell dissolves into light. With a happy squeak, a tiny seal-like creature splashes out of the tide pool and nuzzles your boot.',
      emberbeetle: 'The fire quartz bursts into a warm flame in the brazier. From the cold ashes crawls a glowing beetle. It sighs with relief, like it has been cold for a very long time.',
      starfinch: 'The stardust swirls up into the nest and forms a tiny, glittering bird. It sings three notes, and the night sky seems to sing back.',
      lumiwing: AD3.LUMI_INTRO,
      cinderling: AD4.CINDER_INTRO,
      sprite: 'All nine stones blaze with light! A shimmering sprite unfurls from the centre stone, does a loop-the-loop, and giggles.',
    };
    this.ui.dialog(`✨ ${info.name}`, [intro[id], `You befriended the ${info.name}! It will come to live on your farm.`, `Perk: ${info.perk}`], { portrait: creaturePortraitURL(id) });
  }

  // ======================= PUZZLES =======================
  rune(o: Obj) {
    const m = this.map; const s = this.s;
    if (s.creatures.mossling) { this.ui.toast('The stone glows with a soft, contented light.'); return; }
    if (o.data.lit) { this.ui.toast('This stone is already glowing.'); return; }
    m.meta.seq = m.meta.seq || [];
    const expected = RUNE_ORDER[m.meta.seq.length];
    if (o.data.sym === expected) {
      o.data.lit = true; m.meta.seq.push(o.data.sym); this.audio.sfx('puzzle');
      this.spawnParticles(o.x * TS + 8, o.y * TS + 4, '#fff070', 8);
      if (m.meta.seq.length === RUNE_ORDER.length) setTimeout(() => this.befriend('mossling'), 500);
    } else {
      for (const r of m.objs) if (r.kind === 'rune') r.data.lit = false;
      m.meta.seq = []; this.audio.sfx('wrong'); this.shake = 0.3;
      this.ui.toast('The stones grumble and go dark. Wrong order.');
    }
  }
  lightstone(o: Obj) {
    const m = this.map; if (this.s.creatures.sprite) { this.ui.toast('The stone hums contentedly.'); return; }
    const stones = m.objs.filter((x) => x.kind === 'lightstone');
    const k = o.data.k, cx = k % 3, cy = Math.floor(k / 3);
    for (const st of stones) { const sx = st.data.k % 3, sy = Math.floor(st.data.k / 3); if (Math.abs(sx - cx) + Math.abs(sy - cy) <= 1) st.data.lit = !st.data.lit; }
    this.audio.sfx('puzzle');
    if (stones.every((st) => st.data.lit)) setTimeout(() => this.befriend('sprite'), 400);
  }
  shrine() {
    const s = this.s;
    if (s.creatures.tidepup) return this.ui.dialog('', 'The little shell shrine glows a soft sea-blue.');
    const txt = 'A tiny shrine shaped like a scallop shell. The inscription reads: "Bring me a shell of every colour, when the moon is up."';
    if (!this.has('rainbow_shell')) return this.ui.dialog('', txt);
    if (s.time < 1200 && s.time >= 360) return this.ui.dialog('', [txt, 'Your rainbow shell glimmers... but nothing happens. Perhaps it needs moonlight.']);
    this.removeItem('rainbow_shell'); this.befriend('tidepup');
  }
  nest() {
    const s = this.s;
    if (s.creatures.starfinch) return this.ui.dialog('', 'The silver nest is empty now. The Starfinch lives on your farm.');
    const txt = 'An empty nest woven from silver twigs. It hums faintly, like it is waiting for something.';
    if (!this.isNight()) return this.ui.dialog('', txt + ' (It seems more alive at night.)');
    if (this.count('stardust') < 3) return this.ui.dialog('', [txt, `Under the night sky, the nest glimmers. It seems to want stardust. Three is a magic number. (You have ${this.count('stardust')}.)`]);
    this.ui.dialog('', 'The nest glows. Offer 3 Stardust?', { choices: [{ label: 'Offer 3 Stardust', fn: () => { this.removeItem('stardust', 3); this.befriend('starfinch'); } }, { label: 'Not now' }] });
  }
  brazier(o: Obj) {
    if (o.data.lit) return this.ui.toast('The brazier burns warmly.');
    if (!this.has('fire_quartz')) return this.ui.dialog('', 'A cold iron brazier, frosted over. Something beneath the ashes shivers. It needs something warm. Very warm.');
    this.removeItem('fire_quartz'); o.data.lit = true; this.befriend('emberbeetle');
  }
  statue() {
    const s = this.s; s.flags.greebRead = true;
    if (s.flags.greebDone) return this.ui.dialog('', 'The Statue of Founder Greeb. Without his hat, he looks oddly relieved.');
    const txt = 'STATUE OF FOUNDER GREEB\n"Bring me that which is a fruit, yet sits in a salad."\nThe statue holds out a stone hand expectantly.';
    if (this.held()?.id !== 'tomato') return this.ui.dialog('', txt + (this.has('tomato') ? '\n\n(Try holding the right item.)' : ''));
    this.removeItem('tomato'); s.flags.greebDone = true; s.gold += 1500; this.addItem('greeb_hat', 1, true); this.audio.sfx('solve');
    this.ui.dialog('', ['You place the tomato in the statue\'s hand. With a grinding noise, the stone hat tips forward and a stash of coins pours out!', '+1,500g and Founder Greeb\'s Hat! (It\'s furniture. Display it proudly.)']);
  }
  fountain() {
    const s = this.s;
    if (s.day % 7 === 2) return this.ui.toast("The fountain isn't working. It's Tuesday.");
    if (s.gold < 1) return this.ui.toast('The fountain gurgles. You have no coins to toss.');
    s.gold -= 1;
    const wishes = ['You toss a coin and wish for good crops. The fountain burps approvingly.', 'You wish for a goose-free life. Somewhere, a goose laughs.', 'You toss a coin. It bounces off a duck. The duck is fine. The wish is void.', 'Your coin sinks. You feel 1% luckier. Probably.'];
    if (!s.flags.fountainLuck && Math.random() < 0.08) { s.flags.fountainLuck = true; this.addItem('old_coin'); return this.ui.toast('You toss a coin... and the fountain spits out an old coin in return!'); }
    this.ui.toast(wishes[Math.floor(Math.random() * wishes.length)]);
  }
  board() {
    const s = this.s; const q = s.quest;
    const notes = ['LOST: One goose. If found, DO NOT return. — Mayor', 'Painting lessons! Learn to paint the fountain. — Ellis', 'Has anyone seen my other sock? — Ellis', 'BAKE-OFF next season! Bring your best pie. (Not the mystery pie.) — Clem'];
    const note = notes[s.day % notes.length];
    // Help Wanted 2.0: multi-step jobs with their own little stories
    const chain = ST.boardChain(this);
    if (chain && !this.ui.dialogOpen()) {
      const giver = NPC_BY_ID[chain.steps[0].who].name;
      return this.ui.dialog('Notice Board', `📋 BIG JOB: "${chain.title}"\nPosted by ${giver}. ${chain.steps.length} steps. Reward: ${chain.rewardText}.`, { choices: [
        { label: 'Take the job', fn: () => ST.startChain(this, chain) },
        { label: q && !q.done ? 'See the small request instead' : 'Not now', fn: () => { if (q && !q.done) this.boardSmall(note); } },
      ] });
    }
    this.boardSmall(note);
  }
  boardSmall(note: string) {
    const s = this.s; const q = s.quest;
    if (!q || q.done) return this.ui.dialog('Notice Board', `No help wanted today.\n\nA pinned note: "${note}"`);
    const who = NPC_BY_ID[q.npc].name;
    const txt = `HELP WANTED: ${who} needs ${q.qty} ${itemName(q.item)}. Reward: ${q.reward}g + friendship.\n\nAnother note: "${note}"`;
    if (this.count(q.item) < q.qty) return this.ui.dialog('Notice Board', txt + `\n\n(You have ${this.count(q.item)}.)`);
    this.ui.dialog('Notice Board', txt, { choices: [{ label: `Deliver ${q.qty} ${itemName(q.item)}`, fn: () => { this.removeItem(q.item, q.qty); q.done = true; s.gold += q.reward; s.stats.earned += q.reward; this.addPts(q.npc, 150); this.audio.sfx('coin'); this.ui.toast(`${who} thanks you! +${q.reward}g`); } }, { label: 'Not now' }] });
  }
  fishPond() {
    const s = this.s; const pd = s.pond; const cap = s.pondLvl >= 2 ? 10 : 5;
    if (s.pondLvl === 0) return this.ui.dialog('', 'A dried-up fish pond, full of cracked mud and one very old boot. Bertram could restore it.');
    if (pd.roe > 0) { this.addItem('roe', pd.roe); pd.roe = 0; this.audio.sfx('pickup'); return; }
    const h = this.held();
    if (h && ITEMS[h.id].cat === 'fish') {
      if (pd.fish && pd.fish !== h.id) return this.ui.toast(`This pond holds ${itemName(pd.fish)}. Only one kind of fish per pond.`);
      if (pd.count >= cap) return this.ui.toast('The pond is full.');
      pd.fish = h.id; pd.count++; this.removeItem(h.id, 1); this.audio.sfx('splash');
      return this.ui.toast(`Added a ${itemName(h.id)} to the pond (${pd.count}/${cap}).`);
    }
    this.ui.toast(pd.fish ? `${pd.count}/${cap} ${itemName(pd.fish)}. They make roe each night.` : 'An empty fish pond. Hold a fish and interact to add it.');
  }

  // ======================= MINES / SEA =======================
  elevator() {
    const s = this.s; const opts = [{ label: 'Floor 1', fn: () => this.warpTo('mine:1', -1, -1, 0, 'ladder') }];
    for (let f = 5; f <= s.mineDeepest; f += 5) opts.push({ label: `Floor ${f}`, fn: () => this.warpTo(`mine:${f}`, -1, -1, 0, 'ladder') });
    if (opts.length === 1) return this.ui.dialog('', 'The mine entrance. Cool air drifts up from below. Enter the mines?', { choices: [{ label: 'Enter', fn: opts[0].fn }, { label: 'Not now' }] });
    this.ui.choiceList('Mine Lift — choose a floor', opts);
  }
  descend() {
    const f = this.map.floor;
    this.world.maps.delete(this.map.id);
    this.warpTo(`mine:${f + 1}`, -1, -1, 0, 'ladder');
  }
  boat(o: Obj) {
    const s = this.s;
    if (o.data.island) {
      const r = this.oceanReturn;
      return this.ui.dialog('', 'Set sail back to the open sea?', { choices: [{ label: 'Set sail', fn: () => this.warpTo('ocean', r?.x ?? 45, r?.y ?? 6, 0, 'splash') }, { label: 'Stay' }] });
    }
    if (!s.boat) return this.ui.dialog('', 'A trim little sailboat with a "FOR SALE" sign. Captain Silas sells it at Barnacle Bait & Boats.');
    this.ui.dialog('', 'Set sail for the outer isles? (Sail onto an island to land. Return to the northern shore to come home.)', { choices: [{ label: 'Set sail!', fn: () => { this.oceanReturn = null; this.warpTo('ocean', -1, -1, 0, 'splash'); } }, { label: 'Not now' }] });
  }
  dive(o: Obj) {
    const s = this.s;
    if (!s.diveGear) return this.ui.dialog('', 'Bubbles rise from below. Something is down there. With diving gear from Captain Silas, you could take a look.');
    const seed = strHash(`${this.map.id}:${o.x}:${o.y}`) % 100000 + absDay(s) * 100003;
    const key = (this.map.kind === 'island' ? 'i' : 'b');
    const id = `dive:${key}:${seed}`;
    if (this.divedToday.has(id)) return this.ui.toast("You've explored this spot today. The bubbles will return tomorrow.");
    if (s.energy < 10) return this.ui.toast('Too tired to dive.');
    this.ui.dialog('', 'Dive beneath the waves? Watch your air!', { choices: [{ label: 'Dive!', fn: () => {
      this.divedToday.add(id); this.energy(8); s.stats.dives++;
      const pt = this.ptile(); this.diveReturn = { map: this.map.id, x: pt.x, y: pt.y };
      this.oxygen = 60; this.warpTo(id, -1, -1, 0, 'splash');
    } }, { label: 'Not now' }] });
  }
  surface() {
    const r = this.diveReturn || { map: 'beach', x: 40, y: 30 };
    this.diveReturn = null; this.ui.oxygen(null);
    this.warpTo(r.map, r.x, r.y, 0, 'splash');
  }

  spawnStar() {
    const pt = this.ptile(); const m = this.map;
    for (let t = 0; t < 40; t++) {
      const x = pt.x + Math.floor(Math.random() * 17) - 8, y = pt.y + Math.floor(Math.random() * 13) - 6;
      if (!m.free(x, y) || m.warpAt(x, y)) continue;
      const tx = x * TS + 8, ty = y * TS + 8;
      this.streaks.push({ sx: tx - 160 - Math.random() * 80, sy: ty - 220, tx, ty, t: 0, dur: 1.3, tile: { x, y } });
      this.audio.sfx('cast');
      return;
    }
  }
  updateStreaks(dt: number) {
    for (const st of this.streaks) {
      st.t += dt;
      if (st.t >= st.dur && st.dur > 0) {
        st.dur = -1;
        const m = this.map;
        if (m.free(st.tile.x, st.tile.y)) {
          m.add('star', st.tile.x, st.tile.y, { solid: false, data: { expire: this.s.time + 120 } });
          this.audio.sfx('star'); this.shake = 0.25;
          this.spawnParticles(st.tx, st.ty, '#fff4a0', 20, 100);
          this.ui.toast('A shooting star landed nearby! Grab it before it fades!');
        }
      }
    }
    this.streaks = this.streaks.filter((s) => s.dur > 0);
  }

  // ======================= ENEMIES =======================
  updateEnemies(dt: number) {
    const p = this.player; const m = this.map;
    for (const e of [...this.enemies]) {
      e.hurt = Math.max(0, e.hurt - dt);
      if (e.type === 'golem') AD.bossThink(this, e, dt);
      let vx = 0, vy = 0;
      const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy);
      if (d < 110) { vx = (dx / d) * e.speed; vy = (dy / d) * e.speed; }
      else { e.wander -= dt; if (e.wander <= 0) { e.wander = 1 + Math.random() * 2; const a = Math.random() * Math.PI * 2; e.wx = Math.cos(a) * e.speed * 0.4; e.wy = Math.sin(a) * e.speed * 0.4; } vx = e.wx; vy = e.wy; }
      vx += e.kx; vy += e.ky; e.kx *= Math.pow(0.02, dt); e.ky *= Math.pow(0.02, dt);
      const nx = e.x + vx * dt, ny = e.y + vy * dt;
      const ok = (x: number, y: number) => !m.solidAt(Math.floor(x / TS), Math.floor((y - 3) / TS));
      if (ok(nx, e.y)) e.x = nx; if (ok(e.x, ny)) e.y = ny;
      if (d < (e.type === 'golem' ? 22 : 11) && p.invuln <= 0 && e.hurt <= 0) {
        this.s.hp -= e.dmg; p.invuln = 1; this.shake = 0.4; this.audio.sfx('hurt');
        if (this.settings.relaxed) this.s.hp = Math.max(1, this.s.hp);
        this.floater(p.x, p.y - 30, `-${e.dmg}`, '#ff6a6a');
        const kx = (p.x - e.x) / (d || 1), ky = (p.y - e.y) / (d || 1);
        for (let k = 0; k < 6; k++) { const tx = p.x + kx * 3, ty = p.y + ky * 3; if (!this.collides(tx, ty)) { p.x = tx; p.y = ty; } }
        this.ui.updateHUD();
        if (this.s.hp <= 0) return this.faint();
      }
    }
  }
  killEnemy(e: Enemy) {
    this.enemies.splice(this.enemies.indexOf(e), 1);
    AD3.onKill(this, e);
    if (e.type === 'guardian') AD5.guardianDown(this);
    this.spawnParticles(e.x, e.y - 6, '#c0b0c0', 12, 60); this.audio.sfx('break');
    if (e.type === 'golem') return AD.bossDefeated(this, e);
    const r = Math.random();
    const drop = e.type === 'puff' ? (r < 0.3 ? 'coal' : r < 0.5 ? 'stone' : null) : e.type === 'snapper' || e.type === 'frostsnap' ? (r < 0.4 ? 'iron' : r < 0.6 ? 'copper' : null) : e.type === 'imp' || e.type === 'magma' ? (r < 0.3 ? 'gold' : r < 0.38 ? 'fire_quartz' : r < 0.6 ? 'coal' : null) : e.type === 'shard' ? (r < 0.3 ? 'amethyst' : r < 0.4 ? 'emerald' : r < 0.42 ? 'prismatic_shard' : null) : (r < 0.4 ? 'clam' : r < 0.55 ? 'coral' : null);
    if (drop) this.addItem(drop);
  }
  faint() {
    const s = this.s;
    this.addGossip('fainted');
    const lost = Math.min(1000, Math.floor(s.gold * 0.1));
    s.gold -= lost; s.hp = Math.floor(s.maxHp / 2); s.energy = Math.min(s.energy, s.maxEnergy / 2);
    s.time = Math.min(1500, s.time + 120);
    if (this.map.meta.live) this.map.meta.live = null;
    this.transitioning = true; this.ui.fade(true);
    setTimeout(() => {
      this.enterMap('clinic', -1, -1, 3);
      this.ui.fade(false); this.transitioning = false;
      this.ui.dialog('Dr. Juniper', [`Easy there. You were found unconscious and brought here. You'll be fine. I've patched you up.`, `The bill was ${lost}g. Medicine isn't free, and neither are the people who carried you. Mostly Hob. He complained the whole way.`], { portrait: portraitURL(NPC_BY_ID.juniper.look, 'juniper') });
    }, 400);
  }

  // ======================= FISHING =======================
  startFishing() {
    const s = this.s, m = this.map, pt = this.ptile(); const [dx, dy] = DV[this.player.dir];
    let tile: { x: number; y: number } | null = null;
    for (let d = 3; d >= 1; d--) { const x = pt.x + dx * d, y = pt.y + dy * d; if ((FISHABLE.has(m.get(x, y)) || (m.meta.fishWhere === 'sky' && m.get(x, y) === T.Cloud)) && !m.objAt(x, y)) { tile = { x, y }; break; } }
    if (!tile) { this.ui.toast('Face some water to cast your line.'); return; }
    if (s.energy <= -15) { this.ui.toast('Too tired to fish.'); return; }
    this.energy(3); this.audio.sfx('cast'); this.startTool('rod', 0);
    const where = m.meta.fishWhere || (m.id === 'farm' ? 'pond' : m.id === 'town' ? 'river' : 'lake');
    // the rebuilt pier reaches deeper water: rarer fish and the odd treasure map
    const pier = m.id === 'beach' && !!m.meta.pier && m.get(pt.x, pt.y) === T.Dock && pt.x <= 19;
    const night = s.time;
    // legendary fish appear only on their festival day, and only once
    const todayFest = SZ.todayFest(this)?.id;
    const pool = FISH.filter((f) => {
      if (LEGENDARY[f.id]) return LEGENDARY[f.id] === todayFest && !s.flags['legend_' + f.id] && f.where.includes(where) && night >= f.from && night <= f.to;
      return f.where.includes(where) && f.seasons.includes(s.season) && night >= f.from && night <= f.to && (!f.rain || s.weather === 'rain' || s.weather === 'storm' || Math.random() < 0.3) && (s.tools.rod || 0) >= (f.minRod || 0);
    });
    let fish = 'sock', diff = 10;
    if (where === 'lava' && !AD5.firefishOk(this)) { this.ui.toast('Fishing in lava? Bold. Nothing bites, but your line is now on fire.'); return; }
    if (pool.length && (Math.random() > 0.12 || where === 'mine')) {
      const wt = (f: any) => f.weight * (pier && f.diff >= 50 ? 2.5 : 1);
      const tot = pool.reduce((a, f) => a + wt(f), 0); let r = Math.random() * tot;
      for (const f of pool) { r -= wt(f); if (r <= 0) { fish = f.id; diff = f.diff; break; } }
    } else fish = AD2.maybeTreasureCatch(this, pier) ? 'treasure_map' : ['sock', 'driftwood', 'seaweed'][Math.floor(Math.random() * 3)];
    if (pier && fish !== 'treasure_map' && !LEGENDARY[fish] && AD2.maybeTreasureCatch(this, true) && Math.random() < 0.4) fish = 'treasure_map';
    // bait halves the wait; tackle helps in the reel
    let wait = 1.5 + Math.random() * 4;
    if (this.has('bait')) { this.removeItem('bait', 1); wait *= 0.5; }
    const barH = 70 + (s.tools.rod || 0) * 18 + (this.has('spinner') ? 16 : 0);
    this.fishing = { phase: 'wait', t: wait, bx: tile.x * TS + 8, by: tile.y * TS + 8, fish, diff, fishY: 150, fishV: 0, fishT: 0, target: 150, barY: 200, barV: 0, barH, prog: 0.3 };
    if (LEGENDARY[fish]) this.ui.toast('Something ENORMOUS is circling your line...');
    this.audio.sfx('splash');
  }
  updateFishingWait(dt: number) {
    const f = this.fishing!;
    if (f.phase === 'wait') { f.t -= dt; if (f.t <= 0) { f.phase = 'bite'; f.t = 1.0; this.audio.sfx('bite'); } }
    else if (f.phase === 'bite') { f.t -= dt; if (f.t <= 0) { this.fishing = null; this.ui.toast('It got away... Press Space quickly when you see the "!"'); } }
  }
  fishPress() {
    const f = this.fishing!;
    if (f.phase === 'wait') { this.fishing = null; this.ui.toast('You reel in your line.'); return; }
    if (f.phase === 'bite') {
      if (f.fish === 'treasure_map') { this.fishing = null; this.addItem('treasure_map'); this.audio.sfx('solve'); this.floater(this.player.x, this.player.y - 30, 'A soggy treasure map!', '#ffe060'); return; }
      if (ITEMS[f.fish].cat === 'junk' || f.fish === 'seaweed') { this.fishing = null; this.addItem(f.fish); this.audio.sfx('splash'); if (f.fish === 'sock') this.floater(this.player.x, this.player.y - 30, 'Another sock?!', '#a0d0ff'); return; }
      f.phase = 'reel'; this.ui.fishShow(true); this.audio.sfx('splash');
    }
  }
  updateReel(dt: number) {
    const f = this.fishing!; const im = this.input;
    const hold = im.isDown(' ') || im.mouse.left || im.isDown('e');
    f.barV += (hold ? -620 : 460) * dt;
    f.barY += f.barV * dt;
    if (f.barY < 0) { f.barY = 0; f.barV *= -0.3; }
    if (f.barY > 300 - f.barH) { f.barY = 300 - f.barH; f.barV *= -0.4; }
    f.fishT -= dt;
    if (f.fishT <= 0) { f.fishT = 0.25 + Math.random() * (1.4 - f.diff / 100); f.target = 15 + Math.random() * 270; }
    const spd = 30 + f.diff * 2.4;
    f.fishV += (Math.sign(f.target - f.fishY) * spd * 6 - f.fishV * 3) * dt;
    f.fishY = Math.max(10, Math.min(290, f.fishY + f.fishV * dt + (Math.random() - 0.5) * f.diff * 0.05));
    const inside = f.fishY >= f.barY && f.fishY <= f.barY + f.barH;
    f.prog += (inside ? 0.3 : -0.22 * (this.has('trap_bobber') ? 0.6 : 1)) * dt;
    this.ui.fishDraw(f);
    if (f.prog >= 1) {
      this.ui.fishShow(false); this.fishing = null;
      const s = this.s;
      const fq = f.diff > 60 && Math.random() < 0.4 ? 2 : Math.random() < 0.3 ? 1 : 0;
      this.addItem(f.fish, 1, true, fq); s.stats.fish++; this.audio.sfx('catch');
      const first = !s.fishCaught[f.fish];
      s.fishCaught[f.fish] = (s.fishCaught[f.fish] || 0) + 1;
      if (first) this.ui.toast(`📘 New entry in your fish encyclopedia: ${itemName(f.fish)}!`);
      if (LEGENDARY[f.fish]) { s.flags['legend_' + f.fish] = true; this.addGossip('legend'); this.fireworksT = 3; this.audio.sfx('solve'); }
      if (f.fish === 'glimmer_koi') this.addGossip('koi');
      if (this.mini?.kind === 'derby') this.mini.count++;
      this.floater(this.player.x, this.player.y - 34, `Caught a ${itemName(f.fish)}!`, '#ffe060');
      this.ui.toast(`You caught a ${itemName(f.fish)}!`, f.fish);
    } else if (f.prog <= 0) {
      this.ui.fishShow(false); this.fishing = null; this.audio.sfx('fail');
      this.ui.toast('The fish escaped!');
    }
  }

  // ======================= DAYS =======================
  passOut() {
    const s = this.s;
    const lost = Math.min(1000, Math.floor(s.gold * 0.1));
    s.gold -= lost;
    this.ui.toast('You passed out from exhaustion...');
    s.flags.passOutBill = lost;
    this.newDay(true);
  }

  /** A new baby joins the family: ask for a name, then they live in the nursery. */
  nameBaby() {
    const s = this.s; s.flags.nameBaby = false;
    const spouse = NPC_BY_ID[s.spouse!]?.name || 'Your partner';
    this.ui.dialog(spouse, ["[blush] {player}... look. Our little one is here. Isn't she... isn't he... isn't this tiny person PERFECT?", 'What shall we call them?'], { portrait: '_', onClose: () => {
      this.ui.prompt('Name your baby', ['Rowan Jr.', 'Pip', 'Juniper', 'Basil', 'Clover', 'Wren II'][s.children.length % 6], (name) => {
        const c: ST.Child = { id: `child_${s.children.length}`, name: (name || 'Pip').slice(0, 14), born: absDay(s), look: ST.makeChildLook(this), stage: 'baby' };
        s.children.push(c);
        const def = ST.registerChild(c, s.children.length - 1);
        s.rel[def.id] = { pts: 500, talked: false, gifts: 0, giftToday: false, dating: false, married: false, events: [], met: true };
        this.npcs.push(new Npc(def));
        this.world.invalidate('house'); this.enterMap('house', this.ptile().x, this.ptile().y);
        this.addGossip('baby'); this.audio.sfx('solve'); this.fireworksT = 2;
        this.ui.toast(`👶 Welcome to the family, ${c.name}!`);
      });
    } });
  }

  newDay(passedOut: boolean) {
    const s = this.s;
    if (CO.isGuest(this)) return; // the host's bed runs the day
    const late = s.time >= 1440;
    this.transitioning = true; this.fishing = null; this.ui.fishShow(false);
    this.ui.fade(true); this.audio.sfx('sleep');
    setTimeout(() => {
      const lines: string[] = [];
      // shipping
      let total = 0;
      for (const b of s.bin) { const v = this.sellPrice(b.id, b.q) * b.n; total += v; s.stats.shipped += b.n; lines.push(`${b.n} × ${b.q ? QUALITY_NAME[b.q] + ' ' : ''}${itemName(b.id)} — ${v}g`); }
      s.gold += total; s.stats.earned += total; s.bin = [];
      // date & weather
      const seasonChange = s.day === 28;
      const nextSeason = seasonChange ? (s.season + 1) % 4 : s.season;
      // crops (outdoors and in the greenhouse)
      const farm = this.world.get('farm');
      const greenhouse = s.greenhouseLvl ? this.world.get('greenhouse') : null;
      const rainToday = s.weather === 'rain' || s.weather === 'storm';
      const { withered } = FP.growCrops(this, farm, rainToday, seasonChange, nextSeason);
      if (greenhouse) { FP.growCrops(this, greenhouse, false, seasonChange, nextSeason); greenhouse.watered.clear(); }
      F3.overnightCrops(this, farm, greenhouse, lines);
      F4.overnight(this, farm, lines);
      F6.overnightDisease(this, [farm, ...F6.landMaps(this)], rainToday || !!s.flags.wetGround, lines);
      F6.overnightLand(this, rainToday, seasonChange, nextSeason);
      if (withered) lines.push(`🍂 ${withered} crop${withered > 1 ? 's' : ''} withered as the season changed.${s.greenhouseLvl ? '' : ' (A greenhouse would protect them.)'}`);
      FP.overnightFarmObjects(this, greenhouse ? [farm, greenhouse] : [farm], lines);
      F5.pollinate(this, greenhouse ? [farm, greenhouse] : [farm], lines);
      F5.wormsOvernight(farm, lines);
      F5.tanksOvernight(this, !!s.flags.irrigated, lines);
      const cellar = s.cellarLvl ? this.world.get('cellar') : null;
      F3.overnightObjects(this, [farm, ...(greenhouse ? [greenhouse] : []), ...(cellar ? [cellar] : [])], lines);
      FP.farmEvent(this, farm, lines);
      // crows raid unprotected crops
      const crops = farm.objs.filter((o) => o.kind === 'crop' && !o.data.dead);
      const scare = farm.objs.filter((o) => o.kind === 'scarecrow');
      if (crops.length >= 8 && !rainToday) {
        let eaten = 0;
        for (const o of crops) {
          if (eaten >= 3) break;
          if (scare.some((sc) => Math.hypot(sc.x - o.x, sc.y - o.y) <= 8)) continue;
          if (Math.random() < 0.04) { farm.remove(o); eaten++; }
        }
        if (eaten) lines.push(`🐦 Crows ate ${eaten} of your crops! A scarecrow would keep them away (craft one with K).`);
      }
      for (let i = 0; i < farm.tiles.length; i++) {
        if (farm.tiles[i] === T.Tilled && !farm.grid[i] && !farm.watered.has(i) && Math.random() < 0.12) farm.tiles[i] = T.Grass;
      }
      farm.watered.clear(); farm.ver++;
      // animals
      F4.breedOvernight(this, lines);
      for (const a of s.animals) {
        const def = ANIMALS[a.type];
        if (a.fed) { a.heart = Math.min(1000, a.heart + 10); a.days++; if (!a.produce && a.days % def.every === 0) a.produce = def.produce; }
        else a.heart = Math.max(0, a.heart - 30 + F4.hardyRefund(a));
        if (!a.pet) a.heart = Math.max(0, a.heart - 10);
        a.fed = false; a.pet = false;
      }
      const ready = s.animals.filter((a) => a.produce).length;
      if (ready) lines.push(`🐔 ${ready} animal${ready > 1 ? 's have' : ' has'} produce waiting for you.`);
      if (s.pondLvl > 0 && s.pond.fish) s.pond.roe = Math.min(30, s.pond.roe + s.pond.count);
      AD2.petOvernight(this, lines);
      TW3.guestHouseNight(this, lines);
      // construction
      for (const p of s.pending) p.days--;
      for (const p of s.pending.filter((p) => p.days <= 0)) {
        (s as any)[`${p.what}Lvl`]++;
        lines.push(`🔨 Bertram finished work on your ${BUILDS[p.what].name}!`);
        this.world.invalidate(p.what === 'house' ? 'house' : p.what);
        if (p.what === 'mushcave') { this.world.invalidate('cellar'); const cel = this.world.get('cellar'); if (!cel.objs.some((o) => o.kind === 'stairs')) cel.add('stairs', 12, 3, { data: {} }); lines.push('🍄 A passage from your cellar now leads down into the Mushroom Cave. Craft mushroom logs (K) to fill it.'); }
        if (p.what === 'cellar') { this.world.invalidate('house'); lines.push('🪜 Stairs down to your new cellar are in the corner of your house. Craft casks (K) to fill it.'); }
      }
      s.pending = s.pending.filter((p) => p.days > 0);
      // wedding
      let weddingToday = false;
      if (s.weddingDay && absDay(s) + 1 >= s.weddingDay && s.spouse) {
        const r = s.rel[s.spouse]; r.married = true; r.dating = false; s.weddingDay = null;
        weddingToday = true; this.addGossip('married');
        lines.push(`💍 Today is your wedding day! The whole town is gathering in the square.`);
      }
      ST.childOvernight(this, lines);
      TW.kidsOvernight(this, lines);
      // spouse helps
      if (s.spouse && s.rel[s.spouse]?.married && !passedOut) {
        const r = Math.random();
        if (r < 0.4) { let k = 0; for (const o of farm.objs) if (o.kind === 'crop' && k < 15) { farm.watered.add(farm.i(o.x, o.y)); k++; } if (k) lines.push(`💕 ${NPC_BY_ID[s.spouse].name} watered some crops for you.`); }
        else if (r < 0.7) { this.addItem('pancakes', 1, true); lines.push(`💕 ${NPC_BY_ID[s.spouse].name} made you pancakes!`); }
      }
      // date advance
      s.day++;
      if (s.day > 28) { s.day = 1; s.season = (s.season + 1) % 4; if (s.season === 0) s.year++; lines.push(`🌸 Welcome to ${SEASONS[s.season]}!`); }
      if (weddingToday) { s.weddingDate = [s.season, s.day, s.year]; s.weddingAbs = absDay(s); }
      ST.anniversaryCheck(this, lines);
      // the forecast queue decides the weather a few days ahead (so the weather station can tell the truth)
      const fcToday = F5.advanceForecast(this);
      s.weather = fcToday.w; s.tomorrow = F5.forecastQueue(this)[0].w;
      s.flags.todayFrost = fcToday.frost; s.flags.todayHeat = fcToday.heat;
      if (s.year === 1 && s.season === 0 && s.day < 3) s.weather = 'sun';
      const todayF = SZ.todayFest(this);
      if (todayF?.map) s.weather = s.season === 3 ? 'snow' : 'sun';
      if (todayF?.id === 'christmas') s.weather = 'snow';
      s.flags.wetGround = rainToday;
      AD2.rollEvent(this, !!todayF);
      if (!todayF) { if (s.flags.todayHeat && s.weather === 'sun') s.event = 'heatwave'; else if (s.event === 'heatwave') s.event = null; }
      // sprinklers water their neighbours each morning (farm and greenhouse)
      let sprinkled = 0;
      for (const mm of greenhouse ? [farm, greenhouse] : [farm]) for (const o of mm.objs) {
        if (o.kind !== 'sprinkler' && o.kind !== 'qsprinkler') continue;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if ((dx === 0 && dy === 0) || (o.kind === 'sprinkler' && dx !== 0 && dy !== 0)) continue;
          if (mm.get(o.x + dx, o.y + dy) === T.Tilled) { mm.watered.add(mm.i(o.x + dx, o.y + dy)); sprinkled++; }
        }
      }
      const irrigated = F4.irrigate(farm); s.flags.irrigated = irrigated > 0;
      if (irrigated && s.weather !== 'rain' && s.weather !== 'storm') lines.push(`🚿 Your irrigation ditches watered ${irrigated} tiles.`);
      if (s.weather === 'rain' || s.weather === 'storm') for (let i = 0; i < farm.tiles.length; i++) if (farm.tiles[i] === T.Tilled) farm.watered.add(i);
      if (s.creatures.tidepup) { let k = 0; for (const o of farm.objs) if (o.kind === 'crop' && Math.random() < (s.flags.evo_tidepup ? 0.6 : 0.3)) { farm.watered.add(farm.i(o.x, o.y)); k++; } if (k && s.weather !== 'rain' && s.weather !== 'storm') lines.push(`🌊 The Tidepup misted ${k} crops.`); }
      // relationships
      const newWeek = (s.day - 1) % 7 === 0;
      for (const id in s.rel) { const r = s.rel[id]; if (!r.talked && r.pts > 0 && !r.married) r.pts = Math.max(0, r.pts - 2); r.talked = false; r.giftToday = false; if (newWeek) r.gifts = 0; }
      // quest
      const qr = new RNG(absDay(s) * 31 + s.seed);
      const pool = NPCS.filter((n) => n.id !== 'wren');
      const seasonal = SEASON_QUEST[s.season];
      const pick = qr.chance(0.4) ? [qr.pick(seasonal), 1, 5] : qr.pick(QUEST_ITEMS as any);
      const qty = qr.int(pick[1] as number, pick[2] as number);
      s.quest = { npc: qr.pick(pool).id, item: pick[0] as string, qty, reward: Math.max(150, ITEMS[pick[0] as string].sell * qty * 3), done: false };
      // energy
      s.energy = passedOut ? Math.floor(s.maxEnergy / 2) : late ? Math.floor(s.maxEnergy * 0.75) : s.maxEnergy;
      s.hp = s.maxHp; s.time = 360; s.speedUntil = 0; s.flags.toldTired = false; s.flags.benchToday = false;
      this.minuteAcc = 0;
      // world
      this.world.newDay();
      this.divedToday.clear(); this.islandsToday.clear(); this.oceanReturn = null; this.diveReturn = null;
      F3.morning(this, farm, greenhouse, lines);
      F4.rollFrost(this, lines);
      F5.stationMorning(this, lines);
      F6.morningLand(this); F6.eventMorning(this, lines);
      TW5.weddingMorning(this, lines); TW5.moveInMorning(this, lines); TW5.feteMorning(this, lines); TW5.mayorMorning(this, lines); TW5.diaryMorning(this);
      TW4.councilMorning(this, lines);
      TW4.coopMarket(this, lines);
      TW4.penpalMorning(this, lines);
      AD4.sanctuaryMorning(this, lines);
      PR3.radioMorning(this, lines);
      if ((s.day - 1) % 7 === 0) TW4.reportCards(this);
      TW3.lifeMorning(this, lines);
      TW3.childrenWork(this, lines);
      if ((s.day - 1) % 7 === 0) { F4.weeklyRep(this, lines); TW3.weeklyHerald(this, lines); }
      TW.projectMorning(this, lines);
      TW.electionMorning(this, lines);
      TW.dailyMail(this);
      const ev = AD2.eventNote(s); if (ev) lines.push(ev);
      if (s.mail.length) lines.push(`✉️ ${s.mail.length} letter${s.mail.length > 1 ? 's are' : ' is'} waiting in your mailbox.`);
      this.world.saveAll();
      ACHV.checkAchievements(this);
      if (s.museum.filter(Boolean).length === MUSEUM_IDS.length && !s.flags.museumGossip) { s.flags.museumGossip = true; this.addGossip('museum'); }
      const house = this.world.get('house');
      const bed = house.spots.bed;
      s.map = 'house'; s.x = bed.x; s.y = bed.y; s.dir = 0;
      for (const n of this.npcs) { n.targetKey = ''; n.path = []; const sp = this.world.spot(this.scheduleTarget(n)); if (sp) n.place(sp.map, sp.x, sp.y); else n.map = 'away'; }
      const ok = saveGame(s);
      CO.hostNewDay(this);
      this.enterMap('house', bed.x, bed.y, 0);
      const title = passedOut ? `You passed out!${s.flags.passOutBill ? ` Dr. Juniper's bill: ${s.flags.passOutBill}g` : ''}` : `Day ${s.day - 1 || 28} complete`;
      if (sprinkled && s.weather !== 'rain' && s.weather !== 'storm') lines.push(`💧 Your sprinklers watered ${sprinkled} tiles.`);
      if (!lines.length) lines.push(passedOut ? 'You wake up in bed with no memory of getting there.' : 'A quiet night.');
      lines.push(...SZ.morningNotes(this));
      lines.push(`<small style="opacity:.7">${ok ? 'Game saved.' : 'Could not save!'} Today: ${SEASONS[s.season]} ${s.day}, ${s.weather}.</small>`);
      this.ui.showSummary(title, lines, total, () => {
        this.ui.fade(false); this.transitioning = false; this.ui.updateHUD(); this.ui.renderHotbar();
        if (s.day === 1) this.ui.toast(`It's the first day of ${SEASONS[s.season]}! New seeds are in stock at Pippa's.`);
        if (weddingToday) PR.weddingScene(this);
        else if (s.flags.nameBaby) this.nameBaby();
      });
    }, 600);
  }
}
