import type { Look } from '../render/art';
import { NPCS } from '../data/npcs';

/** q: quality (0 normal, 1 silver, 2 gold, 3 iridium). */
export interface Stack { id: string; n: number; q?: number; }
export interface AnimalState { id: number; type: string; name: string; home: 'coop' | 'barn'; heart: number; fed: boolean; pet: boolean; produce: string | null; days: number; }
export interface RelState { pts: number; talked: boolean; gifts: number; giftToday: boolean; dating: boolean; married: boolean; events: number[]; met: boolean; }

export interface SaveState {
  v: number; name: string; farm: string; look: Look;
  day: number; season: number; year: number; time: number;
  gold: number; energy: number; maxEnergy: number; hp: number; maxHp: number;
  inv: (Stack | null)[]; slot: number; invSize: number;
  tools: Record<string, number>;
  map: string; x: number; y: number; dir: number;
  rel: Record<string, RelState>;
  flags: Record<string, any>;
  houseLvl: number; coopLvl: number; barnLvl: number; pondLvl: number; greenhouseLvl: number; minecartLvl: number;
  animals: AnimalState[]; nextAnimalId: number;
  pet: { type: 'cat' | 'dog'; name: string; heart: number; pet: boolean } | null;
  pond: { fish: string | null; count: number; roe: number };
  farmMap: any | null;
  /** Saved copies of maps that remember changes between days (greenhouse, island chain). */
  persist: Record<string, any>;
  farmType: string;
  furniture: { id: string; x: number; y: number }[];
  creatures: Record<string, boolean>;
  bin: Stack[];
  weather: 'sun' | 'rain' | 'storm' | 'snow'; tomorrow: 'sun' | 'rain' | 'storm' | 'snow';
  mineDeepest: number;
  seed: number;
  pending: { what: string; days: number }[];
  quest: { npc: string; item: string; qty: number; reward: number; done: boolean } | null;
  stats: { earned: number; shipped: number; fish: number; stars: number; islands: number; dives: number };
  spouse: string | null; weddingDay: number | null; boat: boolean; diveGear: boolean;
  weddingDate: [number, number, number] | null; weddingAbs: number | null;
  speedUntil: number;
  recipes: string[];
  museum: boolean[];
  stories: Record<string, { step: number; day: number }>;
  gossip: { key: string; day: number }[];
  children: any[];
  fishCaught: Record<string, number>;
  pins: { map: string; x: number; y: number; label: string }[];
  saveSlot: number;
  cellarLvl: number;
  /** Town projects: materials donated so far, and finished projects. */
  town: { given: Record<string, Record<string, number>>; done: Record<string, number> };
  /** Letters waiting in the mailbox. */
  mail: { from: string; text: string; gift?: [string, number] }[];
  /** Active treasure map: where the X is. */
  treasure: { map: string; x: number; y: number; hint: string } | null;
  /** Today's special weather event. */
  event: 'aurora' | 'heatwave' | null;
  achievements: Record<string, number>;
  /** Running counts for achievements. */
  tally: Record<string, number>;
  /** Batch 4 systems. */
  mushcaveLvl: number;
  rep: { score: number; tier: number; parts: Record<string, number> };
  life: Record<string, any>;
  rival: { pts: number; wins: number; losses: number; friend: boolean };
  herald: { week: number; title: string; html: string }[];
  reviews: { name: string; stars: number; text: string; day: number }[];
  codex: Record<string, { seen: number; killed: number; calmed: number }>;
  logbook: { day: number; boat: string }[];
  constellations: string[];
  gen: number;
}

/** Bring older saves up to date with new fields. */
export function migrate(s: SaveState) {
  s.recipes = s.recipes || ['fried_egg', 'baked_potato', 'salad'];
  s.museum = s.museum || [];
  for (const n of NPCS) if (!s.rel[n.id] && !n.id.startsWith('child_')) s.rel[n.id] = { pts: 0, talked: false, gifts: 0, giftToday: false, dating: false, married: false, events: [], met: false };
  if (s.flags.gotTools === undefined) s.flags.gotTools = s.inv.some((st) => st?.id === 'hoe');
  if (s.flags.tut === undefined) s.flags.tut = -1;
  s.greenhouseLvl = s.greenhouseLvl || 0; s.minecartLvl = s.minecartLvl || 0;
  s.persist = s.persist || {}; s.farmType = s.farmType || 'standard';
  s.stories = s.stories || {}; s.gossip = s.gossip || []; s.children = s.children || [];
  s.fishCaught = s.fishCaught || {}; s.pins = s.pins || []; s.saveSlot = s.saveSlot ?? 1; // 0 = a co-op guest's borrowed copy, never saved
  s.weddingDate = s.weddingDate || null; s.weddingAbs = s.weddingAbs || null;
  s.cellarLvl = s.cellarLvl || 0;
  s.town = s.town || { given: {}, done: {} };
  s.mail = s.mail || []; s.treasure = s.treasure || null; s.event = s.event || null;
  s.achievements = s.achievements || {}; s.tally = s.tally || {};
  s.mushcaveLvl = s.mushcaveLvl || 0;
  s.rep = s.rep || { score: 0, tier: 0, parts: {} };
  s.life = s.life || {}; s.rival = s.rival || { pts: 0, wins: 0, losses: 0, friend: false };
  s.herald = s.herald || []; s.reviews = s.reviews || []; s.codex = s.codex || {}; s.logbook = s.logbook || [];
  s.constellations = s.constellations || []; s.gen = s.gen || 1; s.creatures = s.creatures || {}; s.bin = s.bin || []; s.furniture = s.furniture || []; s.flags = s.flags || {};
  for (const a of s.animals || []) (a as any).traits = (a as any).traits || [];
  if (s.flags.water !== undefined && s.flags.water > 20 + (s.tools.can || 0) * 10) s.flags.water = 20 + (s.tools.can || 0) * 10;
  return s;
}

export const PLAYER_LOOKS: Look[] = [
  { skin: '#f0c8a0', hair: '#5a3a20', style: 'short', shirt: '#3a7ab8', pants: '#4a3a2a', hat: 'cap' },
  { skin: '#e8b890', hair: '#c04a2a', style: 'long', shirt: '#5aa070', pants: '#3a4a6a' },
  { skin: '#a86a4a', hair: '#1a1a1a', style: 'bun', shirt: '#e0a040', pants: '#3a3a5a', dress: true },
  { skin: '#7a4a30', hair: '#2a1a10', style: 'spiky', shirt: '#c04a5a', pants: '#3a3a3a' },
  { skin: '#f8dcc0', hair: '#f0d070', style: 'pony', shirt: '#8a5ac0', pants: '#4a5a3a' },
];

export function newState(name: string, farm: string, look: Look, farmType = 'standard', slot = 1): SaveState {
  const rel: Record<string, RelState> = {};
  for (const n of NPCS) if (!n.id.startsWith('child_')) rel[n.id] = { pts: 0, talked: false, gifts: 0, giftToday: false, dating: false, married: false, events: [], met: false };
  // You arrive with just a snack: the Mayor gives you seeds, and Grandpa's tools wait in the cabin.
  const inv: (Stack | null)[] = new Array(36).fill(null);
  inv[11] = { id: 'bread', n: 3 };
  return migrate({
    v: 2, name: name || 'Farmer', farm: farm || 'Sunny Acre', look,
    day: 1, season: 0, year: 1, time: 600,
    gold: 500, energy: 270, maxEnergy: 270, hp: 100, maxHp: 100,
    inv, slot: 0, invSize: 24,
    tools: { hoe: 0, can: 0, axe: 0, pick: 0, scythe: 0, rod: 0, sword: 0, pail: 0, shears: 0 },
    map: 'station', x: 17, y: 5, dir: 0,
    rel, flags: { intro: true, gotTools: false, tut: -1 },
    houseLvl: 0, coopLvl: 0, barnLvl: 0, pondLvl: 0, greenhouseLvl: 0, minecartLvl: 0,
    animals: [], nextAnimalId: 1, pet: null,
    pond: { fish: null, count: 0, roe: 0 },
    farmMap: null, persist: {}, farmType, furniture: [], creatures: {}, bin: [],
    weather: 'sun', tomorrow: 'sun', mineDeepest: 0,
    seed: Math.floor(Math.random() * 1e6),
    pending: [], quest: null,
    stats: { earned: 0, shipped: 0, fish: 0, stars: 0, islands: 0, dives: 0 },
    spouse: null, weddingDay: null, weddingDate: null, weddingAbs: null, boat: false, diveGear: false, speedUntil: 0,
    recipes: ['fried_egg', 'baked_potato', 'salad'], museum: [],
    stories: {}, gossip: [], children: [], fishCaught: {}, pins: [], saveSlot: slot,
    cellarLvl: 0, town: { given: {}, done: {} }, mail: [], treasure: null, event: null, achievements: {}, tally: {},
  } as unknown as SaveState);
}

// ======================= SAVE SLOTS =======================
const KEY = 'driftwood_hollow_save_v1';
export const SLOTS = 3;
const slotKey = (n: number) => (n === 1 ? KEY : `${KEY}_slot${n}`);
const LAST = 'driftwood_hollow_last_slot';
export const SAVE_HOOKS: ((s: SaveState) => void)[] = [];
export function saveGame(s: SaveState) {
  if (s.saveSlot === 0) return true; // a co-op guest's borrowed copy of the host's farm
  for (const h of SAVE_HOOKS) try { h(s); } catch {}
  try { localStorage.setItem(slotKey(s.saveSlot || 1), JSON.stringify(s)); localStorage.setItem(LAST, String(s.saveSlot || 1)); return true; } catch { return false; }
}
export function loadSlot(n: number): SaveState | null { try { const t = localStorage.getItem(slotKey(n)); return t ? { ...JSON.parse(t), saveSlot: n } : null; } catch { return null; } }
export function loadGame(): SaveState | null { let last = 1; try { last = +(localStorage.getItem(LAST) || 1); } catch {} return loadSlot(last) || loadSlot(1) || loadSlot(2) || loadSlot(3); }
export function hasSave() { for (let i = 1; i <= SLOTS; i++) if (loadSlot(i)) return true; return false; }
export function deleteSlot(n: number) { try { localStorage.removeItem(slotKey(n)); } catch {} }
export function deleteSave() { deleteSlot(1); }
export function firstEmptySlot() { for (let i = 1; i <= SLOTS; i++) if (!loadSlot(i)) return i; return 0; }
export function slotSummary(n: number) {
  const s = loadSlot(n); if (!s) return null;
  return { name: s.name, farm: s.farm, day: s.day, season: s.season, year: s.year, gold: s.gold, look: s.look };
}
/** A save as plain text you can copy between devices (base64 of the JSON). */
export function saveToCode(s: SaveState) { return btoa(unescape(encodeURIComponent(JSON.stringify(s)))); }
export function codeToSave(code: string): SaveState | null {
  try { const t = code.trim(); const json = t.startsWith('{') ? t : decodeURIComponent(escape(atob(t))); const s = JSON.parse(json); return s && s.name && s.inv ? s : null; } catch { return null; }
}
export function writeSlot(n: number, s: SaveState) { s.saveSlot = n; return saveGame(s); }

export const absDay = (s: SaveState) => (s.year - 1) * 112 + s.season * 28 + s.day;
export const hearts = (pts: number) => Math.min(10, Math.floor(pts / 250));
export function fmtTime(t: number) {
  const h = Math.floor(t / 60) % 24, m = Math.floor(t % 60 / 10) * 10;
  const ap = h < 12 ? 'am' : 'pm'; const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${m.toString().padStart(2, '0')} ${ap}`;
}
