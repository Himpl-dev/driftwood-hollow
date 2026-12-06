// Automated balance tests: bundles src/game/balance.ts with rolldown (no browser needed), runs the checks and the
// 100-year simulation, prints a summary and writes tools/balance-report.md. Exits with code 1 if any check fails.
// Run: node tools/balance.mjs
import { rolldown } from 'rolldown';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const entry = path.join(root, 'src/game/balance.ts');
const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dh-balance-')), 'balance.mjs');
const bundle = await rolldown({ input: entry, platform: 'node', logLevel: 'silent' });
await bundle.write({ file: out, format: 'esm' });
const B = await import(pathToFileURL(out).href);
const r = B.runBalance();
fs.writeFileSync(path.join(root, 'tools/balance-report.md'), B.reportMarkdown(r));
for (const c of r.checks) console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.name}${c.ok ? '' : '  — ' + c.info}`);
const fails = r.checks.filter((c) => !c.ok).length;
console.log(`\n${r.checks.length - fails}/${r.checks.length} passed. Full report: tools/balance-report.md`);
process.exit(fails ? 1 : 0);
