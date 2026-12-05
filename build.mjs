// Builds the site's HTML pages from src/ into the repository root, which GitHub Pages serves.
// Usage: node build.mjs
// - src/layout.html and src/layout-app.html wrap every page
// - src/partials/*.html are shared pieces, included with {{> name}}
// - src/pages/**.html are the pages; the first line is a JSON comment with the page settings
// - src/site.json holds business details (phone, email, licence); empty values are left out of the pages
import fs from 'node:fs';
import path from 'node:path';

const SRC = 'src', PAGES = path.join(SRC, 'pages');
const site = JSON.parse(fs.readFileSync(path.join(SRC, 'site.json'), 'utf8'));
const read = f => fs.readFileSync(f, 'utf8');
const partials = Object.fromEntries(fs.readdirSync(path.join(SRC, 'partials')).map(f => [f.replace('.html', ''), read(path.join(SRC, 'partials', f))]));

function walk(dir) {
  return fs.readdirSync(dir, {withFileTypes: true}).flatMap(d => d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]);
}

// {{#site.key}}...{{/site.key}} keeps its content only when the value is set
function render(tpl, vars) {
  let out = tpl;
  for (let k = 0; k < 4; k++) out = out.replace(/\{\{> ([\w-]+)\}\}/g, (_, n) => partials[n] ?? '');
  out = out.replace(/\{\{#site\.(\w+)\}\}([\s\S]*?)\{\{\/site\.\1\}\}/g, (_, k, body) => site[k] ? body : '');
  out = out.replace(/\{\{site\.(\w+)\}\}/g, (_, k) => site[k] ?? '');
  out = out.replace(/\{\{(\w+)\}\}/g, (m, k) => k in vars ? vars[k] : m);
  return out;
}

const written = [];
for (const file of walk(PAGES).filter(f => f.endsWith('.html'))) {
  const rel = path.relative(PAGES, file);
  const src = read(file);
  const m = src.match(/^<!--(\{[\s\S]*?\})-->\n?/);
  if (!m) throw new Error(rel + ': first line must be a JSON comment with the page settings');
  const meta = JSON.parse(m[1]);
  const body = src.slice(m[0].length);
  const depth = rel.split(path.sep).length - 1;
  const root = meta.absolute ? site.base : '../'.repeat(depth);
  const url = site.url + rel.replace(/index\.html$/, '').split(path.sep).join('/');
  const scripts = (meta.scripts || []).map(s => '<script src="' + root + 'assets/js/' + s + '"></script>').join('\n');
  const layout = read(path.join(SRC, meta.layout === 'app' ? 'layout-app.html' : 'layout.html'));
  let html = render(layout.replace('{{body}}', body), {
    root, title: meta.title, description: meta.description, url, scripts,
    image: site.url + 'assets/img/hero.jpg', robots: meta.noindex ? 'noindex' : 'index,follow'
  });
  if (meta.nav) html = html.replaceAll('data-nav="' + meta.nav + '"', 'data-nav="' + meta.nav + '" data-current');
  fs.mkdirSync(path.dirname(rel) || '.', {recursive: true});
  fs.writeFileSync(rel, html);
  if (!meta.noindex) written.push(url);
}

fs.writeFileSync('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  written.sort().map(u => '  <url><loc>' + u + '</loc></url>').join('\n') + '\n</urlset>\n');
fs.writeFileSync('robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + site.url + 'sitemap.xml\n');

const missing = ['phone', 'email', 'licence', 'brokerage'].filter(k => !site[k]);
console.log('Built ' + written.length + ' pages.');
if (missing.length) console.log('Not set in src/site.json yet, so left off the pages: ' + missing.join(', '));
