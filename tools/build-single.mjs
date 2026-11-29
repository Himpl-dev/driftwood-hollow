// Packs the production build (dist/) into ONE self-contained HTML file with the JS inlined.
// Usage: npm run build && node tools/build-single.mjs [outFile] [--fragment]
//   --fragment  omit <!doctype>/<html>/<head>/<body> wrappers (for hosts that add their own skeleton)
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const fragment = args.includes('--fragment');
const out = args.find((a) => !a.startsWith('--')) || 'dist/driftwood-hollow.html';
const html = fs.readFileSync('dist/index.html', 'utf8');
const m = html.match(/<script type="module" crossorigin src="\.\/assets\/([^"]+)"><\/script>/);
if (!m) throw new Error('Could not find the bundled script tag in dist/index.html');
const js = fs.readFileSync(path.join('dist/assets', m[1]), 'utf8').replace(/<\/script/gi, '<\\/script');
let page = html.replace(m[0], '');
const inline = `<script type="module">\n${js}\n</script>`;
if (fragment) {
  const title = page.match(/<title>[\s\S]*?<\/title>/)?.[0] ?? '';
  const style = page.match(/<style>[\s\S]*?<\/style>/)?.[0] ?? '';
  const body = page.match(/<body>([\s\S]*?)<\/body>/)?.[1] ?? '';
  page = `${title}\n${style}\n${body.trim()}\n${inline}\n`;
} else {
  page = page.replace('</body>', `${inline}\n</body>`);
}
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, page);
console.log(`Wrote ${out} (${(page.length / 1024).toFixed(0)} KB)`);
