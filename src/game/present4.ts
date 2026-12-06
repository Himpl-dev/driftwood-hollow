// Presentation, part 4: voiced festivals (crowd murmur and the host's speeches read aloud, subtitled by the
// dialogue box), soundtrack layers that grow with your life in the valley, dialogue text size and spacing, and
// postcards made from scrapbook photos.
import type { Game } from './game';
import { NPC_BY_ID, NPCS } from '../data/npcs';
import { hearts, absDay } from './state';
import { festActive } from './seasonal';
import { feteToday, movedIn } from './town5';
import { PALS } from './town4';
import { listPhotos } from './present3';
import { getLang } from './i18n';
import { el, esc } from './ui';

// ======================= SOUNDTRACK LAYERS & CROWDS =======================
/** 0-3 extra instrument layers: one for close friendships, one for a well-known farm, one for a growing town. */
export function layerCount(g: Game) {
  const s = g.s; let n = 0;
  const met = NPCS.filter((d) => s.rel[d.id]?.met && !d.id.startsWith('child_'));
  if (met.length && met.reduce((a, d) => a + hearts(s.rel[d.id].pts), 0) / met.length >= 4) n++;
  if ((s.rep?.score || 0) >= 50) n++;
  if (Object.keys(s.town?.done || {}).length >= 3 || movedIn(s)) n++;
  return n;
}
export function updateAudio(g: Game) {
  const a = g.audio, f = festActive(g);
  a.layers = layerCount(g);
  a.crowd = g.settings.festVoice !== false && ((!!f && f.map === g.map.id) || (!!feteToday(g.s) && g.map.id === 'town' && g.s.time >= 600 && g.s.time < 960));
}

// ======================= VOICED FESTIVALS =======================
/** At a festival, the host's lines are read aloud as the dialogue box shows them (the box is the subtitle). */
export function festSpeak(g: Game, speaker: string, text: string) {
  if (g.settings.festVoice === false || typeof speechSynthesis === 'undefined') return;
  const f = festActive(g); if (!f || f.map !== g.map.id) return;
  const host = NPC_BY_ID[f.host || 'bramble']; if (!host || host.name !== speaker) return;
  const clean = text.replace(/\*[^*]*\*/g, '').replace(/^\[\w+\]\s*/, '').trim(); if (!clean) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(clean.slice(0, 300));
    const lang = getLang(); u.lang = lang === 'en' ? 'en-GB' : lang;
    u.pitch = host.id === 'bramble' ? 0.7 : 1; u.rate = 0.95; u.volume = Math.min(1, g.settings.sfx + 0.2);
    speechSynthesis.speak(u);
  } catch {}
}

// ======================= DIALOGUE TEXT SIZE =======================
export const SPACING: Record<string, number> = { normal: 1.45, relaxed: 1.75, wide: 2.05 };
export function applyDialogueText(g: Game) {
  let st = document.getElementById('dialogue-text-style');
  if (!st) { st = document.createElement('style'); st.id = 'dialogue-text-style'; document.head.appendChild(st); }
  const k = g.settings.dialogueScale || 1, lh = SPACING[g.settings.lineSpacing || 'normal'] || 1.45;
  st.textContent = `#dialog .text { font-size: ${Math.round(19 * k)}px !important; line-height: ${lh} !important; ${lh > 1.5 ? 'word-spacing: .08em;' : ''} } #dialog .choices .btn { font-size: ${Math.round(15 * Math.max(1, k * 0.9))}px; }`;
}

// ======================= POSTCARDS =======================
export function postcards(s: any): Record<string, { photo: string; label: string; day: number }> { return (s.flags.postcards = s.flags.postcards || {}); }
export async function openPostcard(g: Game, photoId: string) {
  const s = g.s, photo = (await listPhotos(s.name)).find((p) => p.id === photoId); if (!photo) return;
  const body = g.ui.openPanel('postcard', '📮 Send a Postcard');
  body.appendChild(el('div', 'note', `<img src="${photo.data}" alt="" style="width:100%;max-width:300px;border:4px solid #fff;box-shadow:0 2px 6px #0004;display:block;margin:0 auto 6px"><small>${esc(photo.label)}: who should get it? Villagers pin postcards up (and like you more, once a week each). Your pen pal sends something back.</small>`));
  const who = NPCS.filter((d) => s.rel[d.id]?.met && !d.id.startsWith('child_')).sort((a, b) => s.rel[b.id].pts - s.rel[a.id].pts).slice(0, 10);
  const grid = el('div'); grid.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px';
  for (const d of who) { const b = el('button', 'btn', d.name) as HTMLButtonElement; b.onclick = () => { sendPostcard(g, d.id, photo); g.ui.closePanel(); }; grid.appendChild(b); }
  const pal = s.life?.penpal ? PALS.find((p) => p.id === s.life.penpal.id) : null;
  if (pal) { const b = el('button', 'btn', `✉️ ${pal.name}`) as HTMLButtonElement; b.onclick = () => { sendPostcard(g, 'pal', photo); g.ui.closePanel(); }; grid.appendChild(b); }
  body.appendChild(grid);
}
export function sendPostcard(g: Game, to: string, photo: { id: string; label: string }) {
  const s = g.s, pc = postcards(s);
  if (to === 'pal') {
    const pal = PALS.find((p) => p.id === s.life.penpal.id)!;
    s.mail.push({ from: pal.name, text: `Dear {player},\nYour postcard (${photo.label}) is on our fridge! Everyone at the post office wants to visit now. Here's a little something from ${pal.town}.\n— ${pal.name.split(' ')[0]}`, gift: [pal.seed, 2] });
    g.ui.toast(`📮 Postcard posted to ${pal.town}!`); return;
  }
  const prev = pc[to]; pc[to] = { photo: photo.id, label: photo.label, day: absDay(s) };
  if (!prev || absDay(s) - prev.day >= 7) g.addPts(to, 80);
  s.tally.postcards = (s.tally.postcards || 0) + 1; g.audio.sfx('pickup');
  g.ui.toast(`📮 Postcard sent to ${NPC_BY_ID[to].name}.`);
}
/** A villager mentions the postcard you sent them (pinned up somewhere). */
export function postcardLine(g: Game, id: string): string | null {
  const p = postcards(g.s)[id]; if (!p || absDay(g.s) - p.day > 14 || Math.random() > 0.5) return null;
  const spot = ['on the fridge', 'above the counter', 'next to my bed', 'on the noticeboard', 'by the window'][id.length % 5];
  return `[happy] I pinned your postcard (${p.label}) up ${spot}. Everyone who comes in asks about it!`;
}
