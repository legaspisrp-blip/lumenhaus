// GitHub Pages has no rewrites. Give each public route its own index.html so links
// answer 200, and 404.html so anything deeper still loads the app.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
const lamps = ['corona', 'arc', 'drop', 'dune', 'pebble'].map((x) => `shop/${x}`);
const articles = ['one-ceiling-light', 'warm-and-cool-light', 'pendant-height', 'chandelier-in-a-low-room'].map((x) => `journal/${x}`);
for (const r of ['halo', 'shop', ...lamps, 'about', 'journal', ...articles, 'services/design', 'services/installation', 'checkout', 'demo', 'crm']) {
  mkdirSync(`dist/${r}`, { recursive: true });
  cpSync('dist/index.html', `dist/${r}/index.html`);
}
cpSync('dist/index.html', 'dist/404.html');
writeFileSync('dist/.nojekyll', '');
