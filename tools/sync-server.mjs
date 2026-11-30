// A tiny save-sync server for Driftwood Hollow. Run it on any computer you control:
//   node tools/sync-server.mjs            (listens on port 8787, stores saves in ./saves)
// Then in the game: Settings → Cloud save → Sync URL = http://<that computer>:8787/save/<any-name-you-like>
// Every save is PUT there; "Load from cloud" GETs it back. There are no accounts, so pick an unguessable name
// (and only run it somewhere you trust, e.g. your home network or behind your own login).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const PORT = +(process.env.PORT || 8787);
const DIR = path.resolve(process.env.SAVES || 'saves');
fs.mkdirSync(DIR, { recursive: true });

http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.end();
  const m = /^\/save\/([\w-]{3,64})$/.exec(req.url || '');
  if (!m) { res.statusCode = 404; return res.end('Use /save/<name>'); }
  const file = path.join(DIR, m[1] + '.json');
  if (req.method === 'GET') {
    if (!fs.existsSync(file)) { res.statusCode = 404; return res.end('{}'); }
    res.setHeader('Content-Type', 'application/json'); return fs.createReadStream(file).pipe(res);
  }
  if (req.method === 'PUT') {
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > 8e6) req.destroy(); });
    req.on('end', () => {
      try { const s = JSON.parse(body); if (!s.name || !s.inv) throw new Error('not a save'); fs.writeFileSync(file, body); res.end('{"ok":true}'); }
      catch { res.statusCode = 400; res.end('{"ok":false}'); }
    });
    return;
  }
  res.statusCode = 405; res.end();
}).listen(PORT, () => console.log(`Driftwood Hollow sync server on http://localhost:${PORT}/save/<name>  (saves in ${DIR})`));
