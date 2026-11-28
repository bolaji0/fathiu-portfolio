/* Build: bundle + minify JS/CSS with esbuild, inline the CSS, pre-render the
   work index into the HTML (for SEO and a no-JS reading), and publish part of
   this site's own source for the Bench's "This site" workspace. */
import { build } from 'esbuild';
import { readFile, writeFile, mkdir, rm, cp, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { PROJECTS, INDEX, CONTACT } from './src/js/data/projects.js';
import { SYSTEMS } from './src/js/data/architectures.js';
import { glyph } from './src/js/lab/layout.js';

// --artifact: a preview build for claude.ai hosting, where fonts must come from Google Fonts
const ARTIFACT = process.argv.includes('--artifact');
const OUT = ARTIFACT ? 'dist-artifact' : 'dist';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const t0 = Date.now();

await rm(OUT, { recursive: true, force: true });
await mkdir(`${OUT}/assets`, { recursive: true });

// 1. JavaScript — ES modules, code-split so heavy experiences load on demand
const js = await build({
  entryPoints: ['src/js/main.js'], bundle: true, splitting: true, format: 'esm', minify: true,
  target: ['es2020', 'safari15'], outdir: `${OUT}/assets`, entryNames: '[name]-[hash]', chunkNames: 'c-[hash]',
  metafile: true, legalComments: 'none', logLevel: 'warning'
});
const mainJs = Object.keys(js.metafile.outputs).find(f => /main-.*\.js$/.test(f)).replace(`${OUT}/`, '');

// 2. CSS — bundled, minified, inlined (one less round trip before first paint)
const css = await build({
  entryPoints: ['src/css/main.css'], bundle: true, minify: true, write: false, external: ['fonts/*'],
  target: ['chrome100', 'safari15', 'firefox100'], logLevel: 'warning'
});
let cssText = css.outputFiles[0].text;
if (ARTIFACT) cssText = cssText.replace(/@font-face\{[^}]*url\(fonts\/[^}]*\}/g, '');

// 3. Static assets + fonts
await cp('public', OUT, { recursive: true });
if (!ARTIFACT) await mkdir(`${OUT}/fonts`, { recursive: true });
if (!ARTIFACT) await cp('node_modules/@fontsource-variable/instrument-sans/files/instrument-sans-latin-standard-normal.woff2', `${OUT}/fonts/instrument-sans.woff2`);
if (!ARTIFACT) await cp('node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2', `${OUT}/fonts/instrument-serif-italic.woff2`);
if (!ARTIFACT) await cp('node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2', `${OUT}/fonts/jetbrains-mono.woff2`);

// 4. Pre-render the work index
const arrow = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M2 6h8M6.5 2.5 10 6l-3.5 3.5"/></svg>';
const ext = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M3 9 9 3M4 3h5v5"/></svg>';
const rows = PROJECTS.map((p, i) => `      <a class="work-row rv" href="#work-${p.id}" data-dossier="${p.id}" style="--i:${i}" aria-label="${esc(p.name)} — ${esc(p.kind)}. Open dossier.">
        <span class="wr-n">${String(i + 1).padStart(2, '0')}</span>
        <span><span class="wr-name">${esc(p.name)}</span><span class="wr-kind">${esc(p.kind)}</span></span>
        ${glyph(p.lab ? SYSTEMS[p.lab] : null)}
        <span class="wr-line">${esc(p.oneLiner)}</span>
        <span class="wr-meta"><span class="st"><span class="status-dot${p.statusKey === 'progress' ? ' status-dot--progress' : ''}" aria-hidden="true"></span>${p.statusKey === 'progress' ? 'In progress' : 'Live'} · ${p.year}</span><span class="label">${esc(p.stack.slice(0, 3).join(' · '))}</span></span>
        <span class="wr-go" aria-hidden="true">${arrow}</span>
      </a>`).join('\n');
const pieces = INDEX.map(x => `        <li class="rv">${x.href ? `<a href="${x.href}" target="_blank" rel="noopener">${esc(x.name)} ${ext}</a>` : `<b>${esc(x.name)}</b>`}<p>${esc(x.kind)}. ${esc(x.note)}</p><span class="stk">${esc(x.stack)}</span></li>`).join('\n');

// 5. HTML
const buildId = createHash('sha1').update(mainJs + cssText).digest('hex').slice(0, 7) + ' · ' + new Date().toISOString().slice(0, 10);
let html = await readFile('index.html', 'utf8');
html = html
  .replace('<!--CSS-->', `<style>${cssText}</style>`)
  .replace('<!--JS-->', `<script type="module" src="${mainJs}"></script>`)
  .replace('<!--WORK_ROWS-->', rows)
  .replace('<!--PIECES-->', pieces)
  .replace('<!--BUILD_ID-->', buildId)
  .replace('__FORM_ACTION__', 'https://formsubmit.co/' + CONTACT.email) // FormSubmit: delivers the contact form to this inbox
  .replace('</title>', `</title>\n<link rel="modulepreload" href="${mainJs}">`);
if (ARTIFACT) html = html
  .replace(/<link rel="preload" href="fonts\/[^>]*>/, '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wdth,wght@75..100,400..700&family=Instrument+Serif:ital@1&family=JetBrains+Mono:wght@400..600&display=swap">');
await writeFile(`${OUT}/index.html`, html);

// 6. The Bench's "This site" workspace: real source of this site
const self = {
  'system/build.mjs': await readFile('build.mjs', 'utf8'),
  'system/lab.js': await readFile('src/js/lab/lab.js', 'utf8'),
  'system/tokens.css': await readFile('src/css/tokens.css', 'utf8'),
  'system/terminal.js': await readFile('src/js/bench/terminal.js', 'utf8')
};
await writeFile(`${OUT}/assets/self.json`, JSON.stringify(self));

// 7. SEO plumbing
await writeFile(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://fathiu.com/</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url></urlset>\n`);

// report
const sizes = [];
for (const f of await readdir(`${OUT}/assets`)) sizes.push(`${f.padEnd(28)} ${((await readFile(`${OUT}/assets/${f}`)).length / 1024).toFixed(1)} KB`);
console.log(`built in ${Date.now() - t0} ms · ${buildId}\nhtml ${(html.length / 1024).toFixed(1)} KB (css inlined ${(cssText.length / 1024).toFixed(1)} KB)\n` + sizes.join('\n'));
