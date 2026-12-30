import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const PAGES = ['index.html', 'experience/index.html', 'projects/index.html', 'elsewhere/index.html'];
const scripts = readdirSync('js').filter((name) => name.endsWith('.js')).sort();
const files = ['styles.css', ...scripts.map((name) => `js/${name}`), ...readdirSync('assets').sort().map((name) => `assets/${name}`)];
const hash = createHash('sha256');
files.forEach((name) => hash.update(name).update(readFileSync(name)));
const version = hash.digest('hex').slice(0, 8);

const imports = Object.fromEntries(scripts.map((name) => [`/js/${name}`, `/js/${name}?v=${version}`]));
const map = `<script type="importmap">${JSON.stringify({ imports })}</script>`;

PAGES.forEach((page) => {
  const html = readFileSync(page, 'utf8')
    .replace(/\n *<script type="importmap">.*<\/script>/, '')
    .replace(/(\/(?:styles\.css|js\/main\.js|assets\/[\w-]+\.\w+))(?:\?v=\w+)?/g, `$1?v=${version}`)
    .replace(/\n( *)<script type="module"/, `\n$1${map}\n$1<script type="module"`);
  writeFileSync(page, html);
});
console.log(version);
