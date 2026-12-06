// Co-op: up to four farmers on one farm over direct WebRTC connections. There is no game server: the host
// shows an "invite code" for each friend, the friend pastes it and gets a "reply code", the host pastes that back.
// The host's farm is the real one. Everyone's changes to the farm, greenhouse and cellar are synced as small
// diffs (the host relays them between guests), gold is shared, the host's clock and sleep run the day, and
// villagers, friendships, stories and town life are shared too, so everyone lives the same story.
// Networks that block direct connections can use a TURN relay you provide in Settings.
import type { Game } from './game';
import type { GameMap, Obj } from '../world/map';
import { migrate, SaveState } from './state';
import { NPCS } from '../data/npcs';
import { Npc } from './entities';
import { World } from '../world/world';
import type { Look } from '../render/art';
import { packCode, unpackCode } from './tech2';

export interface Peer { id: string; map: string; x: number; y: number; dir: number; frame: number; look: Look | null; name: string; spectator?: boolean; }
interface Snap { tiles: Uint8Array; objs: Map<string, string>; wat: Set<number>; }
interface Link { id: string; pc: RTCPeerConnection; ch: RTCDataChannel | null; open: boolean; }
export interface Coop {
  role: 'host' | 'guest'; links: Link[]; open: boolean; pc: RTCPeerConnection; ch: RTCDataChannel | null;
  peers: Peer[]; snaps: Map<string, Snap>; lastGold: number; tPos: number; tSync: number; tClock: number; tWorld: number;
  status: string; onStatus?: (s: string) => void; inbox: Record<string, string[]>; lastRel: Record<string, any> | null;
  /** This browser only watches (no farming, no clock, follows the host's camera). */
  spectator?: boolean;
}
export const MAX_GUESTS = 3;
const SYNCED = ['farm', 'greenhouse', 'cellar'];
const BAG_KEY = 'driftwood_coop_bag';
// A public STUN server lets browsers find a route to each other across the internet. Only connection addresses
// are exchanged, never game data. An optional TURN relay (Settings) carries the connection when no direct route exists.
export function iceServers(g: Game): RTCIceServer[] {
  const ice: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }];
  const st = g.settings;
  if (st.turnUrl) ice.push({ urls: st.turnUrl.split(',').map((u) => u.trim()).filter(Boolean), username: st.turnUser || undefined, credential: st.turnPass || undefined });
  return ice;
}
export function rtcConfig(g: Game): RTCConfiguration { return { iceServers: iceServers(g), iceTransportPolicy: g.settings.turnOnly && g.settings.turnUrl ? 'relay' : 'all' }; }

/** Codes are deflated and base64url-encoded so they fit in a QR code. Old plain codes still work. */
const enc = (d: RTCSessionDescription | null) => packCode(JSON.stringify(d));
const dec = async (s: string) => JSON.parse(await unpackCode(s));
function waitIce(pc: RTCPeerConnection) {
  return new Promise<void>((res) => {
    if (pc.iceGatheringState === 'complete') return res();
    const t = setTimeout(res, 3000);
    pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } });
  });
}
function status(g: Game, s: string) { if (!g.coop) return; g.coop.status = s; g.coop.onStatus?.(s); }
function blank(role: 'host' | 'guest'): Coop {
  return { role, links: [], open: false, pc: null as any, ch: null, peers: [], snaps: new Map(), lastGold: 0, tPos: 0, tSync: 0, tClock: 0, tWorld: 0, status: '', inbox: {}, lastRel: null };
}
const rid = () => Math.random().toString(36).slice(2, 8);
function refresh(c: Coop) { c.open = c.links.some((l) => l.open); c.pc = c.links[0]?.pc; c.ch = c.links[0]?.ch || null; }

// ======================= CONNECTING =======================
/** Host: make an invite code for one more friend (up to three). */
export async function host(g: Game): Promise<string> {
  if (!g.coop || g.coop.role !== 'host') { close(g); g.coop = blank('host'); }
  const c = g.coop;
  for (const l of [...c.links]) if (!l.open && l.pc.connectionState !== 'connecting') { try { l.pc.close(); } catch {} c.links.splice(c.links.indexOf(l), 1); }
  if (c.links.length >= MAX_GUESTS) throw new Error('full');
  const pc = new RTCPeerConnection(rtcConfig(g));
  const link: Link = { id: rid(), pc, ch: null, open: false };
  c.links.push(link);
  wire(g, link, pc.createDataChannel('driftwood', { ordered: true }));
  await pc.setLocalDescription(await pc.createOffer());
  await waitIce(pc);
  refresh(c);
  status(g, `Invite code ready (${c.links.filter((l) => l.open).length + 1} of ${MAX_GUESTS} friends). Send it, then paste their reply code here.`);
  return await enc(pc.localDescription);
}
/** Host: paste a friend's reply code to connect the newest invite. */
export async function acceptReply(g: Game, code: string) {
  const c = g.coop; if (!c) return;
  const link = [...c.links].reverse().find((l) => !l.pc.remoteDescription); if (!link) return;
  await link.pc.setRemoteDescription(await dec(code));
  status(g, 'Connecting...');
}
/** Guest: paste an invite code and get a reply code to send back. */
export async function join(g: Game, invite: string, spectate = false): Promise<string> {
  close(g);
  const pc = new RTCPeerConnection(rtcConfig(g));
  g.coop = blank('guest'); g.coop.spectator = spectate;
  const link: Link = { id: 'host', pc, ch: null, open: false };
  g.coop.links.push(link); refresh(g.coop);
  pc.ondatachannel = (e) => wire(g, link, e.channel);
  await pc.setRemoteDescription(await dec(invite));
  await pc.setLocalDescription(await pc.createAnswer());
  await waitIce(pc);
  status(g, 'Reply code ready. Send it back to the host. The game starts as soon as they paste it.');
  return await enc(pc.localDescription);
}
export function close(g: Game) {
  const c = g.coop; if (!c) return;
  try { send(g, { t: 'bye' }); } catch {}
  for (const l of c.links) { try { l.ch?.close(); l.pc.close(); } catch {} }
  if (c.role === 'guest') saveBag(g);
  g.coop = null;
}

function wire(g: Game, link: Link, ch: RTCDataChannel) {
  const c = g.coop!; link.ch = ch;
  ch.onopen = () => {
    link.open = true; refresh(c); status(g, 'Connected!');
    if (c.role === 'guest') send(g, { t: 'me', name: guestName(), look: guestLook(), spectator: !!c.spectator });
  };
  ch.onclose = () => {
    if (g.coop !== c) return;
    link.open = false; refresh(c);
    const gone = c.role === 'host' ? c.peers.find((p) => p.id === link.id) : null;
    c.peers = c.role === 'host' ? c.peers.filter((p) => p.id !== link.id) : [];
    if (c.role === 'host') broadcast(g, { t: 'left', pid: link.id });
    status(g, c.open ? `${gone?.name || 'A friend'} left.` : 'Disconnected.');
    g.ui.toast(`🤝 ${gone?.name || 'Your co-op partner'} has left.`);
  };
  ch.onmessage = (e) => receive(g, link, String(e.data));
}

// ======================= MESSAGES =======================
const CHUNK = 15000;
function sendOn(l: Link, msg: any) {
  if (!l.ch || l.ch.readyState !== 'open') return;
  const txt = JSON.stringify(msg);
  if (txt.length <= CHUNK) { l.ch.send(txt); return; }
  // big messages (whole saves) go in pieces
  const id = rid(), n = Math.ceil(txt.length / CHUNK);
  for (let i = 0; i < n; i++) l.ch.send(JSON.stringify({ t: 'part', id, i, n, d: txt.slice(i * CHUNK, (i + 1) * CHUNK) }));
}
/** To everyone (host) or to the host (guest). */
function send(g: Game, msg: any) { for (const l of g.coop?.links || []) sendOn(l, msg); }
/** Host only: to every guest except one. */
function broadcast(g: Game, msg: any, except?: Link) { for (const l of g.coop?.links || []) if (l !== except) sendOn(l, msg); }
function peerFor(c: Coop, id: string, name = 'Friend', look: Look | null = null) {
  let p = c.peers.find((x) => x.id === id);
  if (!p) { p = { id, map: 'farm', x: 0, y: 0, dir: 0, frame: 0, look, name }; c.peers.push(p); }
  return p;
}
function receive(g: Game, link: Link, raw: string) {
  const c = g.coop; if (!c) return;
  let m: any; try { m = JSON.parse(raw); } catch { return; }
  if (m.t === 'part') {
    const box = (c.inbox[m.id] = c.inbox[m.id] || []); box[m.i] = m.d;
    if (box.filter((x) => x !== undefined).length === m.n) { delete c.inbox[m.id]; receive(g, link, box.join('')); }
    return;
  }
  const host = c.role === 'host';
  switch (m.t) {
    case 'me': { // host learns who joined, then sends the farm and the roster
      const p = peerFor(c, link.id, m.name, m.look); p.name = m.name; p.look = m.spectator ? null : m.look; p.spectator = !!m.spectator;
      g.world.saveAll();
      sendOn(link, { t: 'hello', save: g.s, name: g.s.name, look: g.s.look, you: link.id, roster: c.peers.filter((x) => x.id !== link.id) });
      broadcast(g, { t: 'joined', pid: link.id, name: m.name, look: m.look, spectator: !!m.spectator }, link);
      c.lastGold = g.s.gold;
      g.ui.toast(m.spectator ? `👀 ${m.name} is watching your farm.` : `🤝 ${m.name} has joined your farm!`); g.audio.sfx('solve');
      break;
    }
    case 'hello': // guest starts playing on the host's farm
      c.peers = [{ id: 'host', map: 'farm', x: 0, y: 0, dir: 0, frame: 0, look: m.look, name: m.name }, ...(m.roster || [])];
      startGuest(g, m.save);
      break;
    case 'joined': if (!host) { const p = peerFor(c, m.pid, m.name, m.spectator ? null : m.look); p.spectator = !!m.spectator; g.ui.toast(m.spectator ? `👀 ${m.name} is watching.` : `🤝 ${m.name} joined the farm.`); } break;
    case 'left': if (!host) c.peers = c.peers.filter((p) => p.id !== m.pid); break;
    case 'pos': {
      const pid = host ? link.id : m.pid || 'host';
      const p = peerFor(c, pid); Object.assign(p, { map: m.map, x: m.x, y: m.y, dir: m.dir, frame: m.frame });
      if (host) broadcast(g, { ...m, pid }, link);
      break;
    }
    case 'diff': applyDiff(g, m); if (host) broadcast(g, m, link); break;
    case 'gold': if (g.s) { g.s.gold += m.d; c.lastGold += m.d; } if (host) broadcast(g, m, link); break;
    case 'clock': if (!host && g.s) Object.assign(g.s, { time: m.time, weather: m.weather, tomorrow: m.tomorrow, event: m.event }); break;
    case 'day': if (!host) newDayGuest(g, m.save); break;
    case 'ship': if (host && g.s) { const ex = g.s.bin.find((b) => b.id === m.id && (b.q || 0) === (m.q || 0)); if (ex) ex.n += m.n; else g.s.bin.push({ id: m.id, n: m.n, q: m.q }); g.ui.toast(`${peerFor(c, link.id).name} shipped ${m.n} item${m.n > 1 ? 's' : ''}.`); } break;
    case 'say': { const who = host ? peerFor(c, link.id).name : m.name || c.peers.find((p) => p.id === (m.pid || 'host'))?.name; g.ui.toast(`💬 ${who}: ${String(m.text).slice(0, 80)}`); if (host) broadcast(g, { ...m, name: who }, link); break; }
    case 'reldelta': if (host && g.s) { applyRelDelta(g, m.d); sendWorld(g); } break;
    case 'world': if (!host && g.s) applyWorld(g, m); break;
    case 'bye': if (host) { link.open = false; refresh(c); c.peers = c.peers.filter((p) => p.id !== link.id); broadcast(g, { t: 'left', pid: link.id }); } else { c.open = false; c.peers = []; g.ui.toast('🤝 The host has ended the session.'); } break;
  }
}

// ======================= SHARED WORLD: VILLAGERS & FRIENDSHIPS =======================
const REL_KEYS = ['pts', 'talked', 'gifts', 'giftToday', 'dating', 'married', 'met'];
function relSnap(s: SaveState) { const o: Record<string, any> = {}; for (const [id, r] of Object.entries(s.rel)) o[id] = { pts: r.pts, talked: r.talked, gifts: r.gifts, giftToday: r.giftToday, met: r.met, events: [...r.events] }; return o; }
/** Guest: what changed in our friendships since we last heard from the host. */
export function relDelta(s: SaveState, prev: Record<string, any>) {
  const d: Record<string, any> = {};
  for (const [id, r] of Object.entries(s.rel)) {
    const p = prev[id]; if (!p) continue;
    const x: any = {};
    if (r.pts !== p.pts) x.dpts = r.pts - p.pts;
    if (r.talked && !p.talked) x.talked = true;
    if (r.giftToday && !p.giftToday) x.giftToday = true;
    if (r.gifts !== p.gifts) x.dgifts = r.gifts - p.gifts;
    if (r.met && !p.met) x.met = true;
    const ev = r.events.filter((e) => !p.events.includes(e)); if (ev.length) x.events = ev;
    if (Object.keys(x).length) d[id] = x;
  }
  return d;
}
export function applyRelDelta(g: Game, d: Record<string, any>) {
  for (const [id, x] of Object.entries(d)) {
    const r = g.s.rel[id]; if (!r) continue;
    if (x.dpts) r.pts = Math.max(0, Math.min(2500, r.pts + x.dpts));
    if (x.talked) r.talked = true; if (x.giftToday) r.giftToday = true; if (x.met) r.met = true;
    if (x.dgifts) r.gifts = Math.max(0, r.gifts + x.dgifts);
    for (const e of x.events || []) if (!r.events.includes(e)) r.events.push(e);
  }
}
function sendWorld(g: Game) {
  const s = g.s;
  broadcast(g, { t: 'world', rel: s.rel, stories: s.stories, life: s.life, town: s.town, gossip: s.gossip, rival: s.rival, quest: s.quest, flags: { news: s.flags.news } });
}
function applyWorld(g: Game, m: any) {
  const c = g.coop!, s = g.s;
  // keep any of our own friendship changes the host hasn't seen yet
  const pending = c.lastRel ? relDelta(s, c.lastRel) : {};
  for (const [id, r] of Object.entries(m.rel as Record<string, any>)) { if (s.rel[id]) Object.assign(s.rel[id], Object.fromEntries(REL_KEYS.map((k) => [k, r[k]])), { events: [...r.events] }); }
  c.lastRel = relSnap(s);
  applyRelDelta(g, pending);
  s.stories = m.stories; s.life = m.life; s.town = m.town; s.gossip = m.gossip; s.rival = m.rival; s.quest = m.quest;
}

// ======================= GUEST SESSION =======================
function guestName() { try { return JSON.parse(localStorage.getItem(BAG_KEY) || '{}').name || 'Friend'; } catch { return 'Friend'; } }
function guestLook(): Look { try { const b = JSON.parse(localStorage.getItem(BAG_KEY) || '{}'); if (b.look) return b.look; } catch {} return { skin: '#e8b890', hair: '#3a2a1a', style: 'pony', shirt: '#c04a8a', pants: '#3a4a6a', hat: 'cap' }; }
export function setGuestIdentity(name: string, look: Look) { try { const b = JSON.parse(localStorage.getItem(BAG_KEY) || '{}'); localStorage.setItem(BAG_KEY, JSON.stringify({ ...b, name, look })); } catch {} }
function loadBag(): any[] | null { try { return JSON.parse(localStorage.getItem(BAG_KEY) || '{}').inv || null; } catch { return null; } }
function saveBag(g: Game) { if (!g.s) return; try { const b = JSON.parse(localStorage.getItem(BAG_KEY) || '{}'); localStorage.setItem(BAG_KEY, JSON.stringify({ ...b, inv: g.s.inv })); } catch {} }
/** The guest's copy of the host's farm: the guest keeps their own name, look and bag, and never saves it locally. */
function guestState(g: Game, save: SaveState): SaveState {
  const s: SaveState = JSON.parse(JSON.stringify(save));
  s.saveSlot = 0; s.name = guestName(); s.look = guestLook();
  const bag = loadBag();
  const inv: any[] = new Array(36).fill(null);
  if (bag) bag.forEach((st, i) => (inv[i] = st));
  else ['hoe', 'can', 'axe', 'pick', 'scythe'].forEach((id, i) => (inv[i] = { id, n: 1 }));
  s.inv = inv; s.invSize = 36; s.slot = 0;
  s.map = 'farm'; s.x = 35; s.y = 12; s.flags = { ...s.flags, intro: false, tut: -2, gotTools: true };
  return s;
}
function startGuest(g: Game, save: SaveState) {
  const s = guestState(g, save);
  document.getElementById('title')?.remove();
  g.fadeInto(s);
  setTimeout(() => { if (g.coop) { g.coop.lastGold = g.s.gold; g.coop.snaps.clear(); g.coop.lastRel = relSnap(g.s); g.ui.toast(`🤝 You're on ${save.name}'s farm! Your bag is your own; gold, the farm and everyone's friendships are shared.`); } }, 700);
}
function newDayGuest(g: Game, save: SaveState) {
  const inv = g.s.inv;
  const s = migrate(guestState(g, save)); s.inv = inv;
  saveBag(g);
  g.ui.fade(true);
  setTimeout(() => {
    g.s = s; g.world = new World(s); g.world.init();
    g.npcs = NPCS.map((d) => new Npc(d));
    for (const n of g.npcs) { const key = g.scheduleTarget(n); const sp = g.world.spot(key); if (sp) n.place(sp.map, sp.x, sp.y); else n.map = 'away'; n.targetKey = key; }
    g.enterMap('farm', 35, 12, 0);
    if (g.coop) { g.coop.snaps.clear(); g.coop.lastGold = s.gold; g.coop.lastRel = relSnap(s); }
    g.ui.fade(false); g.ui.updateHUD(); g.ui.renderHotbar();
    g.ui.toast(`☀️ A new day on ${save.farm}: ${['Spring', 'Summer', 'Autumn', 'Winter'][s.season]} ${s.day}.`);
  }, 500);
}

// ======================= WORLD SYNC =======================
const okey = (o: Obj) => `${o.kind}@${o.x},${o.y}`;
const oser = (o: Obj) => JSON.stringify({ kind: o.kind, x: o.x, y: o.y, w: o.w, h: o.h, solid: o.solid, hp: o.hp, data: o.data });
function snap(m: GameMap): Snap {
  const objs = new Map<string, string>(); for (const o of m.objs) if (o.kind !== 'building') objs.set(okey(o), oser(o));
  return { tiles: Uint8Array.from(m.tiles), objs, wat: new Set(m.watered) };
}
function makeDiff(m: GameMap, prev: Snap) {
  const tiles: [number, number][] = [];
  for (let i = 0; i < m.tiles.length; i++) if (m.tiles[i] !== prev.tiles[i]) { tiles.push([i, m.tiles[i]]); prev.tiles[i] = m.tiles[i]; }
  const add: string[] = [], del: string[] = [], seen = new Set<string>();
  for (const o of m.objs) {
    if (o.kind === 'building') continue;
    const k = okey(o), j = oser(o); seen.add(k);
    if (prev.objs.get(k) !== j) { add.push(j); prev.objs.set(k, j); }
  }
  for (const k of [...prev.objs.keys()]) if (!seen.has(k)) { del.push(k); prev.objs.delete(k); }
  const wat: number[] = [], unw: number[] = [];
  for (const i of m.watered) if (!prev.wat.has(i)) { wat.push(i); prev.wat.add(i); }
  for (const i of [...prev.wat]) if (!m.watered.has(i)) { unw.push(i); prev.wat.delete(i); }
  return tiles.length || add.length || del.length || wat.length || unw.length ? { t: 'diff', id: m.id, tiles, add, del, wat, unw } : null;
}
function applyDiff(g: Game, d: any) {
  const c = g.coop!; const m = g.world?.maps.get(d.id); if (!m) return;
  const sn = c.snaps.get(d.id) || snap(m);
  for (const [i, v] of d.tiles) { if (m.tiles[i] !== v) { m.tiles[i] = v; m.ver++; } sn.tiles[i] = v; }
  for (const k of d.del) { const o = m.objs.find((x) => x.kind !== 'building' && okey(x) === k); if (o) m.remove(o); sn.objs.delete(k); }
  for (const j of d.add) {
    const o = JSON.parse(j); const k = `${o.kind}@${o.x},${o.y}`;
    const old = m.objs.find((x) => x.kind !== 'building' && okey(x) === k); if (old) m.remove(old);
    const blocking = m.objAt(o.x, o.y); if (blocking && blocking.kind !== 'building') m.remove(blocking);
    m.add(o.kind, o.x, o.y, { w: o.w, h: o.h, solid: o.solid, hp: o.hp, data: o.data });
    sn.objs.set(k, j);
  }
  for (const i of d.wat) { m.watered.add(i); sn.wat.add(i); }
  for (const i of d.unw) { m.watered.delete(i); sn.wat.delete(i); }
  c.snaps.set(d.id, sn);
}

/** Called every frame while connected. */
export function tick(g: Game, dt: number) {
  const c = g.coop; if (!c || !c.open || !g.s || !g.playing) return;
  if (c.spectator) return; // watchers only listen
  c.tPos -= dt; c.tSync -= dt; c.tClock -= dt; c.tWorld -= dt;
  if (c.tPos <= 0) { c.tPos = 0.1; const p = g.player; send(g, { t: 'pos', map: g.map.id, x: Math.round(p.x), y: Math.round(p.y), dir: p.dir, frame: p.frame }); }
  if (g.s.gold !== c.lastGold) { send(g, { t: 'gold', d: g.s.gold - c.lastGold }); c.lastGold = g.s.gold; }
  if (c.tSync <= 0) {
    c.tSync = 0.3;
    for (const id of SYNCED) {
      const m = g.world.maps.get(id); if (!m) continue;
      const sn = c.snaps.get(id);
      if (!sn) { c.snaps.set(id, snap(m)); continue; }
      const d = makeDiff(m, sn); if (d) send(g, d);
    }
  }
  if (c.role === 'host' && c.tClock <= 0) { c.tClock = 2; const s = g.s; send(g, { t: 'clock', time: s.time, weather: s.weather, tomorrow: s.tomorrow, event: s.event }); }
  if (c.tWorld <= 0) {
    c.tWorld = c.role === 'host' ? 5 : 1;
    if (c.role === 'host') sendWorld(g);
    else if (c.lastRel) { const d = relDelta(g.s, c.lastRel); if (Object.keys(d).length) { send(g, { t: 'reldelta', d }); c.lastRel = relSnap(g.s); } }
  }
}
/** Host: after sleeping, send the new day to every guest. */
export function hostNewDay(g: Game) { const c = g.coop; if (c?.role === 'host' && c.open) { c.snaps.clear(); send(g, { t: 'day', save: g.s }); c.lastGold = g.s.gold; } }
/** Guest: shipping goes into the host's bin. */
export function guestShip(g: Game, id: string, n: number, q?: number) { send(g, { t: 'ship', id, n, q }); }
export function say(g: Game, text: string) { send(g, { t: 'say', text, name: g.s?.name }); }
export const isGuest = (g: Game) => g.coop?.role === 'guest';
export const guestsConnected = (g: Game) => g.coop?.links.filter((l) => l.open).length || 0;
export const isSpectator = (g: Game) => !!g.coop?.spectator;
/** Spectators follow the host around: same map, camera on the host. Returns true while watching. */
export function spectate(g: Game): boolean {
  const c = g.coop; if (!c?.spectator || !g.playing) return false;
  const h = c.peers.find((p) => p.id === 'host'); g.hidePlayer = true;
  if (h && h.map && h.map !== g.map.id && !g.transitioning) { try { g.enterMap(h.map, Math.floor(h.x / 16), Math.floor(h.y / 16), 0); } catch {} }
  if (h) { g.camFocus = { x: h.x, y: h.y - 8 }; g.player.x = h.x; g.player.y = h.y; }
  return true;
}
