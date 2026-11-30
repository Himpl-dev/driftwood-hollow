// Co-op: two farmers on one farm over a direct WebRTC connection. There is no game server: the host
// shows an "invite code", the guest pastes it and gets a "reply code", the host pastes that back.
// The host's farm is the real one. Both players' changes to the farm, greenhouse and cellar are
// synced as small diffs, gold is shared, and the host's clock and sleep run the day.
import type { Game } from './game';
import type { GameMap, Obj } from '../world/map';
import { migrate, SaveState } from './state';
import { NPCS } from '../data/npcs';
import { Npc } from './entities';
import { World } from '../world/world';
import type { Look } from '../render/art';

export interface Peer { map: string; x: number; y: number; dir: number; frame: number; look: Look | null; name: string; }
interface Snap { tiles: Uint8Array; objs: Map<string, string>; wat: Set<number>; }
export interface Coop {
  role: 'host' | 'guest'; pc: RTCPeerConnection; ch: RTCDataChannel | null; open: boolean;
  peers: Peer[]; snaps: Map<string, Snap>; lastGold: number; tPos: number; tSync: number; tClock: number;
  status: string; onStatus?: (s: string) => void; inbox: Record<string, string[]>;
}
const SYNCED = ['farm', 'greenhouse', 'cellar'];
const BAG_KEY = 'driftwood_coop_bag';
// A public STUN server lets the two browsers find a route to each other across the internet.
// On the same network it isn't needed. Only connection addresses are exchanged, never game data.
const ICE: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }];

const enc = (d: RTCSessionDescription | null) => btoa(JSON.stringify(d));
const dec = (s: string) => JSON.parse(atob(s.trim()));
function waitIce(pc: RTCPeerConnection) {
  return new Promise<void>((res) => {
    if (pc.iceGatheringState === 'complete') return res();
    const t = setTimeout(res, 3000);
    pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } });
  });
}
function status(g: Game, s: string) { if (!g.coop) return; g.coop.status = s; g.coop.onStatus?.(s); }
function blank(role: 'host' | 'guest', pc: RTCPeerConnection): Coop {
  return { role, pc, ch: null, open: false, peers: [], snaps: new Map(), lastGold: 0, tPos: 0, tSync: 0, tClock: 0, status: '', inbox: {} };
}

// ======================= CONNECTING =======================
/** Host: make an invite code to send to a friend. */
export async function host(g: Game): Promise<string> {
  close(g);
  const pc = new RTCPeerConnection({ iceServers: ICE });
  g.coop = blank('host', pc);
  const ch = pc.createDataChannel('driftwood', { ordered: true });
  wire(g, ch);
  await pc.setLocalDescription(await pc.createOffer());
  await waitIce(pc);
  status(g, 'Invite code ready. Send it to your friend, then paste their reply code here.');
  return enc(pc.localDescription);
}
/** Host: paste the friend's reply code to connect. */
export async function acceptReply(g: Game, code: string) {
  if (!g.coop) return;
  await g.coop.pc.setRemoteDescription(dec(code));
  status(g, 'Connecting...');
}
/** Guest: paste an invite code and get a reply code to send back. */
export async function join(g: Game, invite: string): Promise<string> {
  close(g);
  const pc = new RTCPeerConnection({ iceServers: ICE });
  g.coop = blank('guest', pc);
  pc.ondatachannel = (e) => wire(g, e.channel);
  await pc.setRemoteDescription(dec(invite));
  await pc.setLocalDescription(await pc.createAnswer());
  await waitIce(pc);
  status(g, 'Reply code ready. Send it back to the host. The game starts as soon as they paste it.');
  return enc(pc.localDescription);
}
export function close(g: Game) {
  const c = g.coop; if (!c) return;
  try { send(g, { t: 'bye' }); } catch {}
  try { c.ch?.close(); c.pc.close(); } catch {}
  if (c.role === 'guest') saveBag(g);
  g.coop = null;
}

function wire(g: Game, ch: RTCDataChannel) {
  const c = g.coop!; c.ch = ch;
  ch.onopen = () => {
    c.open = true; status(g, 'Connected!');
    if (c.role === 'guest') send(g, { t: 'me', name: guestName(), look: guestLook() });
  };
  ch.onclose = () => { if (g.coop === c) { c.open = false; c.peers = []; status(g, 'Disconnected.'); g.ui.toast('🤝 Your co-op partner has left.'); } };
  ch.onmessage = (e) => receive(g, String(e.data));
}

// ======================= MESSAGES =======================
const CHUNK = 15000;
function send(g: Game, msg: any) {
  const c = g.coop; if (!c?.ch || c.ch.readyState !== 'open') return;
  const txt = JSON.stringify(msg);
  if (txt.length <= CHUNK) { c.ch.send(txt); return; }
  // big messages (whole saves) go in pieces
  const id = Math.random().toString(36).slice(2, 8), n = Math.ceil(txt.length / CHUNK);
  for (let i = 0; i < n; i++) c.ch.send(JSON.stringify({ t: 'part', id, i, n, d: txt.slice(i * CHUNK, (i + 1) * CHUNK) }));
}
function receive(g: Game, raw: string) {
  const c = g.coop; if (!c) return;
  let m: any; try { m = JSON.parse(raw); } catch { return; }
  if (m.t === 'part') {
    const box = (c.inbox[m.id] = c.inbox[m.id] || []); box[m.i] = m.d;
    if (box.filter((x) => x !== undefined).length === m.n) { delete c.inbox[m.id]; receive(g, box.join('')); }
    return;
  }
  switch (m.t) {
    case 'me': // host learns who joined, then sends the farm
      c.peers = [{ map: 'farm', x: 0, y: 0, dir: 0, frame: 0, look: m.look, name: m.name }];
      g.world.saveAll();
      send(g, { t: 'hello', save: g.s, name: g.s.name, look: g.s.look });
      c.lastGold = g.s.gold;
      g.ui.toast(`🤝 ${m.name} has joined your farm!`); g.audio.sfx('solve');
      break;
    case 'hello': // guest starts playing on the host's farm
      c.peers = [{ map: 'farm', x: 0, y: 0, dir: 0, frame: 0, look: m.look, name: m.name }];
      startGuest(g, m.save);
      break;
    case 'pos': {
      const p = c.peers[0]; if (p) Object.assign(p, { map: m.map, x: m.x, y: m.y, dir: m.dir, frame: m.frame });
      break;
    }
    case 'diff': applyDiff(g, m); break;
    case 'gold': if (g.s) { g.s.gold += m.d; c.lastGold += m.d; } break;
    case 'clock':
      if (c.role === 'guest' && g.s) { Object.assign(g.s, { time: m.time, weather: m.weather, tomorrow: m.tomorrow, event: m.event }); }
      break;
    case 'day': if (c.role === 'guest') newDayGuest(g, m.save); break;
    case 'ship': if (c.role === 'host' && g.s) { const ex = g.s.bin.find((b) => b.id === m.id && (b.q || 0) === (m.q || 0)); if (ex) ex.n += m.n; else g.s.bin.push({ id: m.id, n: m.n, q: m.q }); g.ui.toast(`${c.peers[0]?.name || 'Your partner'} shipped ${m.n} item${m.n > 1 ? 's' : ''}.`); } break;
    case 'say': g.ui.toast(`💬 ${c.peers[0]?.name}: ${String(m.text).slice(0, 80)}`); break;
    case 'bye': c.open = false; c.peers = []; g.ui.toast('🤝 Your co-op partner has left.'); break;
  }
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
  setTimeout(() => { if (g.coop) { g.coop.lastGold = g.s.gold; g.coop.snaps.clear(); g.ui.toast(`🤝 You're on ${save.name}'s farm! Your bag is your own; gold and the farm are shared.`); } }, 700);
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
    if (g.coop) { g.coop.snaps.clear(); g.coop.lastGold = s.gold; }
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
  c.tPos -= dt; c.tSync -= dt; c.tClock -= dt;
  if (c.tPos <= 0) { c.tPos = 0.1; const p = g.player; send(g, { t: 'pos', map: g.map.id, x: Math.round(p.x), y: Math.round(p.y), dir: p.dir, frame: p.frame }); }
  if (g.s.gold !== c.lastGold) { send(g, { t: 'gold', d: g.s.gold - c.lastGold }); c.lastGold = g.s.gold; }
  if (c.tSync <= 0) {
    c.tSync = 0.3;
    for (const id of SYNCED) {
      const m = g.world.maps.get(id); if (!m) continue;
      let sn = c.snaps.get(id);
      if (!sn) { c.snaps.set(id, snap(m)); continue; }
      const d = makeDiff(m, sn); if (d) send(g, d);
    }
  }
  if (c.role === 'host' && c.tClock <= 0) { c.tClock = 2; const s = g.s; send(g, { t: 'clock', time: s.time, weather: s.weather, tomorrow: s.tomorrow, event: s.event }); }
}
/** Host: after sleeping, send the new day to the guest. */
export function hostNewDay(g: Game) { const c = g.coop; if (c?.role === 'host' && c.open) { c.snaps.clear(); send(g, { t: 'day', save: g.s }); c.lastGold = g.s.gold; } }
/** Guest: shipping goes into the host's bin. */
export function guestShip(g: Game, id: string, n: number, q?: number) { send(g, { t: 'ship', id, n, q }); }
export function say(g: Game, text: string) { send(g, { t: 'say', text }); }
export const isGuest = (g: Game) => g.coop?.role === 'guest';
