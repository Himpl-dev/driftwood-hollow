// Tech, part 2: the in-game mod editor (build a mod's items, crops, fish, dialogue, quests and heart events
// through forms, then install or export the JSON) and performance mode.
import type { Game } from './game';
import { NPCS } from '../data/npcs';
import * as AC from './access';
import { esc } from './ui';
import { villagerForm, mapForm } from './tech2';

const DRAFT = 'driftwood_mod_draft';
export interface ModDraft { name: string; description: string; items: any[]; crops: any[]; fish: any[]; dialogue: Record<string, string[]>; quests: any[]; events: any[]; villagers: any[]; maps: any[]; }
export function blankMod(): ModDraft { return { name: 'My Mod', description: '', items: [], crops: [], fish: [], dialogue: {}, quests: [], events: [], villagers: [], maps: [] }; }
export function loadDraft(): ModDraft { try { return { ...blankMod(), ...JSON.parse(localStorage.getItem(DRAFT) || '{}') }; } catch { return blankMod(); } }
export function saveDraft(d: ModDraft) { try { localStorage.setItem(DRAFT, JSON.stringify(d)); } catch {} }
const slug = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'thing';
const ICONS = ['round', 'long', 'berry', 'flower', 'leafy', 'wheat', 'gem', 'fish', 'shell', 'mushroom', 'jar', 'bottle', 'bowl', 'pie', 'cup', 'box'];
const SEASON_NAMES = ['Spring', 'Summer', 'Autumn', 'Winter'];

/** Turn the draft into a mod file: strips empty sections. */
export function buildMod(d: ModDraft) {
  const m: any = { name: d.name.trim() || 'My Mod' };
  if (d.description.trim()) m.description = d.description.trim();
  for (const k of ['items', 'crops', 'fish', 'quests', 'events', 'villagers', 'maps'] as const) if (d[k]?.length) m[k] = d[k];
  const dl = Object.fromEntries(Object.entries(d.dialogue).filter(([, v]) => v.length)); if (Object.keys(dl).length) m.dialogue = dl;
  return m;
}
/** Problems that would stop the mod working, in plain words. */
export function validate(d: ModDraft): string[] {
  const out: string[] = [];
  const ids = new Set<string>();
  for (const it of [...d.items, ...d.crops, ...d.fish]) { if (ids.has(it.id)) out.push(`Two things share the id "${it.id}".`); ids.add(it.id); }
  for (const c of d.crops) { if (!c.seasons?.length) out.push(`${c.name} needs at least one season.`); if (!(c.days > 0)) out.push(`${c.name} needs a growing time.`); }
  for (const q of d.quests) if (!q.steps?.length) out.push(`Quest "${q.title}" has no steps.`);
  for (const e of d.events) if (!e.lines?.length) out.push(`The heart event for ${e.who} has no lines.`);
  for (const v of d.villagers || []) if (NPCS.some((n) => n.id === v.id)) out.push(`A villager called ${v.name} already exists.`);
  for (const m of d.maps || []) if (!m.tiles?.length) out.push(`The map ${m.name} is empty.`);
  return out;
}

/** Draws the editor into a container (the title screen's mod page, or a panel). */
export function modEditor(root: HTMLElement, back: () => void) {
  const d = loadDraft();
  const villagers = NPCS.filter((n) => !n.id.startsWith('child_'));
  const vOpts = villagers.map((n) => `<option value="${n.id}">${esc(n.name)}</option>`).join('');
  const render = () => {
    saveDraft(d);
    const problems = validate(d);
    const json = JSON.stringify(buildMod(d), null, 2);
    root.innerHTML = `<h1 style="font-size:36px">✏️ Mod Editor</h1><div class="box cr-box" style="max-height:80vh;overflow:auto">
      <div class="note">Build a mod without writing JSON. Fill in a form and press Add; everything you add is listed below and saved as a draft in this browser. When you're happy, install it (then reload) or export the file to share.</div>
      <div class="slotrow"><label class="nm">Mod name <input id="me-name" class="promptin" value="${esc(d.name)}" aria-label="Mod name"></label></div>
      <div class="slotrow"><label class="nm">Description <input id="me-desc" class="promptin" style="width:100%" value="${esc(d.description)}" aria-label="Description"></label></div>
      <details open><summary><b>🌱 Crop</b> (seeds appear in Pippa's shop in its seasons)</summary>
        <input id="c-name" class="promptin" placeholder="Name, e.g. Kiwi" aria-label="Crop name"> <select id="c-icon" class="btn" aria-label="Icon">${ICONS.map((i) => `<option>${i}</option>`).join('')}</select>
        <input id="c-c" type="color" value="#7a9a3a" aria-label="Main colour"> <input id="c-c2" type="color" value="#4a6a2a" aria-label="Second colour"><br>
        ${SEASON_NAMES.map((s, i) => `<label><input type="checkbox" class="c-season" value="${i}"${i === 1 ? ' checked' : ''}> ${s}</label>`).join(' ')}
        · Days <input id="c-days" type="number" min="1" max="28" value="6" style="width:50px" aria-label="Days to grow"> · Seed price <input id="c-seed" type="number" value="60" style="width:60px" aria-label="Seed price"> · Sells for <input id="c-sell" type="number" value="90" style="width:60px" aria-label="Sell price"> · Regrows every <input id="c-regrow" type="number" min="0" value="0" style="width:45px" aria-label="Regrow days"> days
        <button class="btn" id="c-add">Add crop</button></details>
      <details><summary><b>🎁 Item</b></summary>
        <input id="i-name" class="promptin" placeholder="Name, e.g. Lucky Charm" aria-label="Item name"> <select id="i-cat" class="btn" aria-label="Category">${['special', 'food', 'forage', 'resource', 'artifact', 'junk'].map((c) => `<option>${c}</option>`).join('')}</select>
        <select id="i-icon" class="btn" aria-label="Icon">${ICONS.map((i) => `<option>${i}</option>`).join('')}</select> <input id="i-c" type="color" value="#e0a040" aria-label="Main colour"> <input id="i-c2" type="color" value="#a06020" aria-label="Second colour">
        Sells for <input id="i-sell" type="number" value="100" style="width:60px" aria-label="Sell price"> Energy <input id="i-energy" type="number" value="0" style="width:50px" aria-label="Energy when eaten"><br>
        <input id="i-desc" class="promptin" style="width:100%" placeholder="Description" aria-label="Item description"> <button class="btn" id="i-add">Add item</button></details>
      <details><summary><b>🐟 Fish</b></summary>
        <input id="f-name" class="promptin" placeholder="Name, e.g. Pike" aria-label="Fish name"> Where <select id="f-where" class="btn" aria-label="Where">${['river', 'lake', 'pond', 'ocean'].map((w) => `<option>${w}</option>`).join('')}</select>
        ${SEASON_NAMES.map((s, i) => `<label><input type="checkbox" class="f-season" value="${i}" checked> ${s}</label>`).join(' ')}
        Difficulty <input id="f-diff" type="range" min="10" max="95" value="40" aria-label="Difficulty"> Sells for <input id="f-sell" type="number" value="120" style="width:60px" aria-label="Sell price">
        <input id="f-c" type="color" value="#5a7a5a" aria-label="Colour"> <button class="btn" id="f-add">Add fish</button></details>
      <details><summary><b>💬 Dialogue line</b></summary>
        <select id="d-who" class="btn" aria-label="Villager">${vOpts}</select> <input id="d-line" class="promptin" style="width:60%" placeholder="Something they might say. {player} is replaced by the player's name." aria-label="Line"> <button class="btn" id="d-add">Add line</button></details>
      <details><summary><b>📜 Quest</b> (a villager asks for items)</summary>
        <input id="q-title" class="promptin" placeholder="Title" aria-label="Quest title"> Giver <select id="q-who" class="btn" aria-label="Giver">${vOpts}</select> from <input id="q-hearts" type="number" min="0" max="10" value="2" style="width:45px" aria-label="Minimum hearts"> hearts<br>
        <input id="q-say" class="promptin" style="width:100%" placeholder="What they say when asking" aria-label="Ask line">
        Needs <input id="q-item" class="promptin" style="width:120px" placeholder="item id, e.g. wood" aria-label="Item needed"> × <input id="q-n" type="number" value="10" style="width:50px" aria-label="Quantity">
        Reward <input id="q-gold" type="number" value="500" style="width:70px" aria-label="Gold reward">g <button class="btn" id="q-add">Add quest</button></details>
      <details><summary><b>💗 Heart event</b></summary>
        <select id="e-who" class="btn" aria-label="Villager">${vOpts}</select> at <input id="e-hearts" type="number" min="0" max="10" value="4" style="width:45px" aria-label="Hearts"> hearts<br>
        <textarea id="e-lines" class="codebox" style="height:60px" placeholder="One line per row. Start a row with a villager id and a colon to change speaker, e.g. goldie: Look at the sea!" aria-label="Event lines"></textarea>
        <input id="e-choice" class="promptin" placeholder="Optional choice the player can pick" aria-label="Choice"> <input id="e-reply" class="promptin" placeholder="Their reply" aria-label="Reply"> <button class="btn" id="e-add">Add event</button></details>
      <div id="me-extra"></div>
      <h3>In this mod</h3>
      <div id="me-list">${listHtml(d)}</div>
      ${problems.length ? `<div class="note" style="color:#a03020">⚠️ ${problems.map(esc).join('<br>')}</div>` : ''}
      <details><summary>JSON preview</summary><textarea class="codebox" readonly style="height:140px" id="me-json" aria-label="Mod JSON">${esc(json)}</textarea></details>
      <div class="cr-actions"><button class="btn" id="me-back">◀ Back</button><button class="btn" id="me-copy">📋 Copy JSON</button><button class="btn" id="me-dl">⬇ Export file</button><button class="btn" id="me-inst"${problems.length ? ' disabled' : ''}>✅ Install</button><button class="btn" id="me-new">🗑 Start over</button></div></div>`;
    const $ = <T extends HTMLElement = HTMLInputElement>(id: string) => root.querySelector('#' + id) as T;
    const extra = $('me-extra') as HTMLElement;
    villagerForm(extra, (v) => { d.villagers = d.villagers || []; d.villagers.push(v); render(); });
    mapForm(extra, (mp) => { d.maps = d.maps || []; d.maps.push(mp); render(); });
    root.querySelectorAll('input,textarea,select').forEach((e) => e.addEventListener('keydown', (ev) => ev.stopPropagation()));
    $('me-name').onchange = () => { d.name = $('me-name').value; render(); };
    $('me-desc').onchange = () => { d.description = $('me-desc').value; saveDraft(d); };
    $('c-add').onclick = () => {
      const name = $('c-name').value.trim(); if (!name) return;
      const seasons = [...root.querySelectorAll<HTMLInputElement>('.c-season:checked')].map((x) => +x.value);
      const regrow = +$('c-regrow').value;
      d.crops.push({ id: slug(name), name, seasons, best: seasons[0] ?? 0, days: +$('c-days').value, seedPrice: +$('c-seed').value, sell: +$('c-sell').value, icon: ($('c-icon') as any).value, c: $('c-c').value, c2: $('c-c2').value, ...(regrow ? { regrow } : {}) });
      render();
    };
    $('i-add').onclick = () => { const name = $('i-name').value.trim(); if (!name) return; const energy = +$('i-energy').value; d.items.push({ id: slug(name), name, cat: ($('i-cat') as any).value, sell: +$('i-sell').value, icon: ($('i-icon') as any).value, c: $('i-c').value, c2: $('i-c2').value, ...(energy ? { energy } : {}), ...($('i-desc').value.trim() ? { desc: $('i-desc').value.trim() } : {}) }); render(); };
    $('f-add').onclick = () => { const name = $('f-name').value.trim(); if (!name) return; const seasons = [...root.querySelectorAll<HTMLInputElement>('.f-season:checked')].map((x) => +x.value); d.fish.push({ id: slug(name), name, sell: +$('f-sell').value, where: [($('f-where') as any).value], seasons, from: 360, to: 1560, diff: +$('f-diff').value, c: $('f-c').value, c2: '#3a4a3a' }); render(); };
    $('d-add').onclick = () => { const who = ($('d-who') as any).value, line = $('d-line').value.trim(); if (!line) return; (d.dialogue[who] = d.dialogue[who] || []).push(line); render(); };
    $('q-add').onclick = () => {
      const title = $('q-title').value.trim(); if (!title) return;
      const who = ($('q-who') as any).value, item = slug($('q-item').value || 'wood'), n = +$('q-n').value;
      d.quests.push({ id: slug(title), title, giver: who, minHearts: +$('q-hearts').value, steps: [{ who, goal: `Bring ${n} ${item.replace(/_/g, ' ')}`, say: [$('q-say').value.trim() || 'Could you help me?'], need: [[item, n]] }], reward: { gold: +$('q-gold').value, hearts: { [who]: 150 }, text: `${$('q-gold').value}g` } });
      render();
    };
    $('e-add').onclick = () => {
      const who = ($('e-who') as any).value;
      const lines = ($('e-lines') as any).value.split('\n').map((l: string) => l.trim()).filter(Boolean).map((l: string) => { const m = /^([a-z_]+):\s*(.*)$/.exec(l); return m && NPCS.some((n) => n.id === m[1]) ? [m[1], m[2]] : [who, l]; });
      if (!lines.length) return;
      const ev: any = { who, hearts: +$('e-hearts').value, lines };
      if ($('e-choice').value.trim()) ev.choices = [{ label: $('e-choice').value.trim(), reply: [who, $('e-reply').value.trim() || '...'], hearts: { [who]: 100 } }, { label: 'Say nothing', reply: [who, '...'] }];
      d.events.push(ev); render();
    };
    root.querySelectorAll<HTMLButtonElement>('[data-rm]').forEach((b) => b.onclick = () => { const [k, i] = b.dataset.rm!.split(':'); if (k === 'dialogue') { const [who, j] = i.split('/'); d.dialogue[who].splice(+j, 1); } else (d as any)[k].splice(+i, 1); render(); });
    $('me-back').onclick = back;
    $('me-copy').onclick = () => { navigator.clipboard?.writeText(json).catch(() => {}); ($('me-json') as any).select?.(); };
    $('me-dl').onclick = () => { try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = `${slug(d.name)}.json`; a.click(); } catch {} };
    $('me-inst').onclick = () => { AC.installMod(buildMod(d)); $('me-inst').textContent = 'Installed ✓ (reload to apply)'; };
    $('me-new').onclick = () => { if (confirm('Clear this draft?')) { Object.assign(d, blankMod()); render(); } };
  };
  render();
}
function listHtml(d: ModDraft) {
  const row = (txt: string, k: string) => `<div class="slotrow"><div class="nm">${txt}</div><button class="btn" data-rm="${k}" aria-label="Remove">✕</button></div>`;
  const out: string[] = [];
  d.crops.forEach((c, i) => out.push(row(`🌱 <b>${esc(c.name)}</b> <small>${c.seasons.map((s: number) => SEASON_NAMES[s]).join('/')} · ${c.days} days · sells ${c.sell}g</small>`, `crops:${i}`)));
  d.items.forEach((c, i) => out.push(row(`🎁 <b>${esc(c.name)}</b> <small>${c.cat} · ${c.sell}g</small>`, `items:${i}`)));
  d.fish.forEach((c, i) => out.push(row(`🐟 <b>${esc(c.name)}</b> <small>${c.where.join(', ')} · difficulty ${c.diff}</small>`, `fish:${i}`)));
  for (const [who, lines] of Object.entries(d.dialogue)) lines.forEach((l, j) => out.push(row(`💬 <b>${esc(who)}</b>: ${esc(l)}`, `dialogue:${who}/${j}`)));
  d.quests.forEach((q, i) => out.push(row(`📜 <b>${esc(q.title)}</b> <small>from ${esc(q.giver)}</small>`, `quests:${i}`)));
  d.events.forEach((e, i) => out.push(row(`💗 <b>${esc(e.who)}</b> <small>${e.hearts} hearts · ${e.lines.length} lines</small>`, `events:${i}`)));
  (d.villagers || []).forEach((v, i) => out.push(row(`🧑 <b>${esc(v.name)}</b> <small>${esc(v.title)} · ${v.schedule.map((x: any) => x.at).join(' → ')}</small>`, `villagers:${i}`)));
  (d.maps || []).forEach((mp, i) => out.push(row(`🗺️ <b>${esc(mp.name)}</b> <small>${mp.w}×${mp.h}, door on ${mp.from.map} at ${mp.from.x},${mp.from.y}</small>`, `maps:${i}`)));
  return out.join('') || '<i>Nothing yet. Add something above.</i>';
}

// ======================= PERFORMANCE MODE =======================
/** Lower render resolution and fewer effects on slow devices. */
export function applyPerf(g: Game) {
  const on = !!g.settings.perf;
  document.body.classList.toggle('perf', on);
  if (g.ren.res !== (on ? 0.5 : 1)) { g.ren.res = on ? 0.5 : 1; g.ren.resize(); }
}
