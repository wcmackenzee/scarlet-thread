import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, normalize } from 'node:path';
import { defineConfig } from 'vite';
import { docs } from './scripts/lib/docs.mjs';
import { DEV_ONLY } from './scripts/lib/texts.mjs';

// The data files keep their names, and browsers and hosts keep copies of them for a while. A new
// build asks for them under a new address, so that its code never meets the numbering of an old one.
function dataVersion(dir = 'public/data') {
  if (!existsSync(dir)) return '';
  const hash = createHash('sha256');
  for (const f of readdirSync(dir, { recursive: true, withFileTypes: true }).filter((x) => x.isFile()).map((x) => join(x.parentPath, x.name)).sort()) hash.update(f).update(readFileSync(f));
  return hash.digest('hex').slice(0, 10);
}

// The commit the site is built from, shown in the key. "+" marks anything other than that commit itself:
// a build with changes not yet committed, or the development server. Without git there is none to show.
function commit(command) {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  try { return git('rev-parse', 'HEAD') + (command === 'serve' || git('status', '--porcelain') ? '+' : ''); } catch { return ''; }
}

// `npm run dev` also offers the versions the site must not carry. A build stops if it would copy one.
const devTexts = () => ({
  name: 'dev-texts',
  configResolved({ command }) {
    const found = DEV_ONLY.filter((id) => existsSync(`public/data/text/${id}`));
    if (command === 'build' && found.length) throw new Error(`public/data/text holds ${found.join(', ')}, which must not be published. Run "npm run data" again.`);
  },
  configureServer(server) {
    server.middlewares.use('/data/text', (req, res, next) => {
      const path = normalize(decodeURIComponent(req.url.split('?')[0])).slice(1); const file = `data/dev/text/${path}`;
      if (!DEV_ONLY.includes(path.split('/')[0]) || !path.endsWith('.json') || !existsSync(file)) return next();
      res.setHeader('content-type', 'application/json'); res.end(readFileSync(file));
    });
  },
});

export default defineConfig(({ command }) => ({
  plugins: [docs(), devTexts()],
  define: { __DATA_VERSION__: JSON.stringify(dataVersion()), __COMMIT__: JSON.stringify(commit(command)) },
}));
