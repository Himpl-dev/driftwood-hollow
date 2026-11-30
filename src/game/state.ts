import type { Look } from '../render/art';
import { NPCS } from '../data/npcs';

export interface Stack { id: string; n: number; }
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
  houseLvl: number; coopLvl: number; barnLvl: number; pondLvl: number;
  animals: AnimalState[]; nextAnimalId: number;
  pet: { type: 'cat' | 'dog'; name: string; heart: number; pet: boolean } | null;
  pond: { fish: string | null; count: number; roe: number };
  farmMap: any | null;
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
  speedUntil: number;
  recipes: string[];
  museum: boolean[];
}

/** Bring older saves up to date with new fields. */
export function migrate(s: SaveState) {
  s.recipes = s.recipes || ['fried_egg', 'baked_potato', 'salad'];
  s.museum = s.museum || [];
  for (const n of NPCS) if (!s.rel[n.id]) s.rel[n.id] = { pts: 0, talked: false, gifts: 0, giftToday: false, dating: false, married: false, events: [], met: false };
  if (s.flags.gotTools === undefined) s.flags.gotTools = s.inv.some((st) => st?.id === 'hoe');
  if (s.flags.tut === undefined) s.flags.tut = -1;
  return s;
}

export const PLAYER_LOOKS: Look[] = [
  { skin: '#f0c8a0', hair: '#5a3a20', style: 'short', shirt: '#3a7ab8', pants: '#4a3a2a', hat: 'cap' },
  { skin: '#e8b890', hair: '#c04a2a', style: 'long', shirt: '#5aa070', pants: '#3a4a6a' },
  { skin: '#a86a4a', hair: '#1a1a1a', style: 'bun', shirt: '#e0a040', pants: '#3a3a5a', dress: true },
  { skin: '#7a4a30', hair: '#2a1a10', style: 'spiky', shirt: '#c04a5a', pants: '#3a3a3a' },
  { skin: '#f8dcc0', hair: '#f0d070', style: 'pony', shirt: '#8a5ac0', pants: '#4a5a3a' },
];

export function newState(name: string, farm: string, look: Look): SaveState {
  const rel: Record<string, RelState> = {};
  for (const n of NPCS) rel[n.id] = { pts: 0, talked: false, gifts: 0, giftToday: false, dating: false, married: false, events: [], met: false };
  // You arrive with just a snack: the Mayor gives you seeds, and Grandpa's tools wait in the cabin.
  const inv: (Stack | null)[] = new Array(36).fill(null);
  inv[11] = { id: 'bread', n: 3 };
  return {
    v: 1, name: name || 'Farmer', farm: farm || 'Sunny Acre', look,
    day: 1, season: 0, year: 1, time: 600,
    gold: 500, energy: 270, maxEnergy: 270, hp: 100, maxHp: 100,
    inv, slot: 0, invSize: 24,
    tools: { hoe: 0, can: 0, axe: 0, pick: 0, scythe: 0, rod: 0, sword: 0, pail: 0, shears: 0 },
    map: 'station', x: 17, y: 5, dir: 0,
    rel, flags: { intro: true, gotTools: false, tut: -1 },
    houseLvl: 0, coopLvl: 0, barnLvl: 0, pondLvl: 0,
    animals: [], nextAnimalId: 1, pet: null,
    pond: { fish: null, count: 0, roe: 0 },
    farmMap: null, furniture: [], creatures: {}, bin: [],
    weather: 'sun', tomorrow: 'sun', mineDeepest: 0,
    seed: Math.floor(Math.random() * 1e6),
    pending: [], quest: null,
    stats: { earned: 0, shipped: 0, fish: 0, stars: 0, islands: 0, dives: 0 },
    spouse: null, weddingDay: null, boat: false, diveGear: false, speedUntil: 0,
    recipes: ['fried_egg', 'baked_potato', 'salad'], museum: [],
  };
}

const KEY = 'driftwood_hollow_save_v1';
export function saveGame(s: SaveState) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
export function loadGame(): SaveState | null {
  try { const t = localStorage.getItem(KEY); return t ? JSON.parse(t) : null; } catch { return null; }
}
export function hasSave() { try { return !!localStorage.getItem(KEY); } catch { return false; } }
export function deleteSave() { try { localStorage.removeItem(KEY); } catch {} }

export const absDay = (s: SaveState) => (s.year - 1) * 112 + s.season * 28 + s.day;
export const hearts = (pts: number) => Math.min(10, Math.floor(pts / 250));
export function fmtTime(t: number) {
  const h = Math.floor(t / 60) % 24, m = Math.floor(t % 60 / 10) * 10;
  const ap = h < 12 ? 'am' : 'pm'; const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${m.toString().padStart(2, '0')} ${ap}`;
}
