// Automated balance tests. Pure data maths, no browser needed: crop profits per season, artisan mark-ups,
// animal payback, tool and building costs, mine difficulty by tool level, and a 100-year simulated farmer
// who reinvests their profits. `node tools/balance.mjs` runs it and writes tools/balance-report.md.
import { ITEMS, CROPS, FRUITS, SEASONS } from '../data/items';
import { ANIMALS, BUILDS, TOOL_UPGRADES } from '../data/shops';
import { ENEMY_STATS } from './entities';

export interface Check { name: string; ok: boolean; info: string; }
export interface CropRow { id: string; name: string; season: number; best: boolean; harvests: number; perDay: number; seed: number; }

/** Expected profit per tile per day for one crop planted all season long in one season. */
export function cropRow(id: string, season: number): CropRow | null {
  const c = CROPS[id]; const seed = ITEMS[c.seed]?.buy || 0;
  if (!seed || !c.seasons.includes(season)) return null;
  const best = c.best === season;
  // thriving crops grow ~30% faster; other seasons lose ~25% of days to struggling
  const days = best ? c.days / 1.3 : c.days / 0.75;
  const yieldPer = (best ? 1.3 : 1) * (id === 'blueberry' || id === 'cranberry' ? 2 : 1);
  let harvests: number, plantings: number;
  if (c.regrow) { const first = Math.ceil(days); harvests = first >= 28 ? 0 : 1 + Math.floor((28 - first) / Math.max(1, c.regrow)); plantings = 1; }
  else { harvests = Math.floor(28 / Math.ceil(days)); plantings = harvests; }
  const sell = ITEMS[id].sell * 1.1; // a little quality on average
  const perDay = (harvests * yieldPer * sell - plantings * seed) / 28;
  return { id, name: c.name, season, best, harvests, perDay: Math.round(perDay * 10) / 10, seed };
}
export function cropTable(): CropRow[] {
  const out: CropRow[] = [];
  for (const id of Object.keys(CROPS)) for (let s = 0; s < 4; s++) { const r = cropRow(id, s); if (r) out.push(r); }
  return out;
}
const ARTISAN: [string, (id: string) => boolean, number][] = [['jam', (id) => FRUITS.has(id), 2], ['pickles', (id) => !FRUITS.has(id), 2], ['wine', (id) => FRUITS.has(id), 3], ['juice', (id) => !FRUITS.has(id), 2]];

/** One farmer, a hundred years: plants the best affordable crop each season, reinvests in more land and animals. */
export function simulate(years = 100) {
  const rows = cropTable();
  let gold = 500, plots = 15, animals = 0;
  const curve: { year: number; gold: number; income: number; plots: number; animals: number }[] = [];
  const firstAfford: Record<string, number> = {};
  const builds = Object.entries(BUILDS).flatMap(([k, b]) => b.levels.filter((l) => l.gold > 0).map((l, i) => ({ k: `${k}${i + 1}`, gold: l.gold })));
  for (let y = 1; y <= years; y++) {
    let income = 0;
    for (let s = 0; s < 4; s++) {
      const pool = rows.filter((r) => r.season === s && r.perDay > 0 && r.seed * plots <= gold + 500);
      const best = pool.sort((a, b) => b.perDay - a.perDay)[0];
      const crop = best ? best.perDay * 28 * plots : 0;
      const animalIncome = animals * 28 * 140;
      const season = crop + animalIncome;
      gold += season; income += season;
      // reinvest: more land (fencing, sprinklers, clearing) and animals, up to a sensible farm size
      const spend = Math.max(0, gold * 0.3);
      // a farmer can only clear, till and water so much in a season, even with sprinklers
      const newPlots = Math.min(Math.floor(spend / 150), 30 + Math.min(y, 10) * 6, 900 - plots); plots += Math.max(0, newPlots); gold -= Math.max(0, newPlots) * 150;
      if (y >= 2 && animals < 24 && gold > 6000) { animals++; gold -= 3000; }
      for (const b of builds) if (firstAfford[b.k] === undefined && gold >= b.gold) firstAfford[b.k] = y + s / 4;
    }
    curve.push({ year: y, gold: Math.round(gold), income: Math.round(income), plots, animals });
  }
  return { curve, firstAfford };
}

export function runBalance() {
  const checks: Check[] = [];
  const add = (name: string, ok: boolean, info = '') => checks.push({ name, ok, info });
  const rows = cropTable();
  for (let s = 0; s < 4; s++) {
    const good = rows.filter((r) => r.season === s && r.perDay > 0);
    add(`${SEASONS[s]} has at least ${s === 3 ? 1 : 3} profitable shop crops`, good.length >= (s === 3 ? 1 : 3), good.map((r) => `${r.name} ${r.perDay}g/day`).join(', '));
  }
  const losers = rows.filter((r) => r.best && r.perDay <= 0);
  add('No crop loses money in its thriving season', !losers.length, losers.map((r) => `${r.name} (${SEASONS[r.season]}) ${r.perDay}g/day`).join(', ') || 'all profitable');
  const bestRows = rows.filter((r) => r.best && r.perDay > 0).sort((a, b) => b.perDay - a.perDay);
  const spread = bestRows.length ? bestRows[0].perDay / Math.max(0.5, bestRows[bestRows.length - 1].perDay) : 1;
  add('Best crop earns at most 15× the weakest (no single must-plant crop)', spread <= 15, `${bestRows[0]?.name} ${bestRows[0]?.perDay}g/day vs ${bestRows[bestRows.length - 1]?.name} ${bestRows[bestRows.length - 1]?.perDay}g/day (×${spread.toFixed(1)})`);
  // artisan goods should beat selling raw for an average input, but not by an absurd margin
  for (const [out, ok, days] of ARTISAN) {
    const inputs = Object.values(ITEMS).filter((i) => i.cat === 'crop' && ok(i.id) && i.sell > 0);
    const avg = inputs.reduce((a, i) => a + i.sell, 0) / Math.max(1, inputs.length);
    const ratio = ITEMS[out].sell / avg;
    add(`${ITEMS[out].name} is worth processing (beats raw, under 6×)`, ratio > 1 && ratio < 6, `${ITEMS[out].sell}g vs average input ${Math.round(avg)}g (×${ratio.toFixed(2)}, ${days} days)`);
  }
  for (const [id, a] of Object.entries(ANIMALS)) {
    const perDay = (ITEMS[a.produce]?.sell || 0) / a.every;
    const payback = a.price / Math.max(1, perDay);
    add(`${a.name} pays for itself within a year`, payback <= 112, `${a.price}g ÷ ${perDay.toFixed(0)}g/day = ${Math.round(payback)} days`);
    void id;
  }
  add('Tool upgrades get steadily pricier', TOOL_UPGRADES.every((u, i) => i === 0 || u.gold > TOOL_UPGRADES[i - 1].gold), TOOL_UPGRADES.map((u) => `${u.name} ${u.gold}g`).join(' → '));
  // mine difficulty: hits to defeat each enemy at the tool level you'd expect there
  const expect: Record<string, number> = { puff: 0, snapper: 1, crab: 0, frostsnap: 1, imp: 2, magma: 2, shard: 3, wisp: 3, golem: 3 };
  for (const [type, st] of Object.entries(ENEMY_STATS)) {
    const lvl = expect[type] ?? 1, dmg = 2 + lvl * 3, hits = Math.ceil(st.hp / dmg);
    const limit = type === 'golem' ? 25 : 6;
    add(`${type}: ${hits} hit${hits > 1 ? 's' : ''} with a level-${lvl} sword (1–${limit})`, hits >= 1 && hits <= limit, `HP ${st.hp}, damage ${dmg}, hurts you for ${st.dmg}`);
  }
  const sim = simulate(100);
  const y1 = sim.curve[0], y100 = sim.curve[99];
  add('Year-one income stays modest even with perfect play (5k–250k)', y1.income >= 5000 && y1.income <= 250000, `${y1.income.toLocaleString()}g`);
  add('Gold never goes backwards after year one', sim.curve.slice(1).every((c, i) => c.gold >= sim.curve[i].gold), `year 2: ${sim.curve[1].gold.toLocaleString()}g, year 10: ${sim.curve[9].gold.toLocaleString()}g`);
  add('The greenhouse is affordable by the end of year 3', (sim.firstAfford.greenhouse1 ?? 99) <= 3, `first affordable in year ${sim.firstAfford.greenhouse1?.toFixed(2) ?? 'never'}`);
  add('Every building is affordable within 6 years', Object.values(sim.firstAfford).length > 0 && Object.values(sim.firstAfford).every((y) => y <= 6), Object.entries(sim.firstAfford).map(([k, y]) => `${k}: y${y.toFixed(1)}`).join(', '));
  add('No runaway economy after 100 years (under a billion gold)', y100.gold < 1e9, `${y100.gold.toLocaleString()}g, ${y100.plots} plots, ${y100.animals} animals`);
  return { checks, crops: rows, curve: sim.curve, firstAfford: sim.firstAfford };
}

export function reportMarkdown(r: ReturnType<typeof runBalance>) {
  const pass = r.checks.filter((c) => c.ok).length;
  const lines = [`# Balance report`, '', `${pass}/${r.checks.length} checks passed.`, '', '| | Check | Details |', '|---|---|---|', ...r.checks.map((c) => `| ${c.ok ? '✅' : '❌'} | ${c.name} | ${c.info.replace(/\|/g, '/')} |`), '',
    '## Crop profit per tile per day', '', '| Crop | Season | Thriving | Harvests | g/day |', '|---|---|---|---|---|',
    ...r.crops.sort((a, b) => a.season - b.season || b.perDay - a.perDay).map((c) => `| ${c.name} | ${SEASONS[c.season]} | ${c.best ? '✨' : ''} | ${c.harvests} | ${c.perDay} |`), '',
    '## 100-year simulated farm', '', '| Year | Gold | Income that year | Plots | Animals |', '|---|---|---|---|---|',
    ...r.curve.filter((c) => c.year <= 5 || c.year % 10 === 0).map((c) => `| ${c.year} | ${c.gold.toLocaleString()} | ${c.income.toLocaleString()} | ${c.plots} | ${c.animals} |`)];
  return lines.join('\n') + '\n';
}
