/* The Bench terminal. A real command interpreter over the portfolio:
   a virtual file system, project data, the Lab, and live page metrics.
   Every command answers with real content — nothing is decorative. */
import { esc, bus, copy } from '../core/util.js';
import { PROJECTS, INDEX, CONTACT } from '../data/projects.js';
import { SYSTEMS, SYSTEM_ORDER } from '../data/architectures.js';
import { snapshot, measureFps, kb } from '../core/runtime.js';

const SECTIONS = ['index', 'about', 'work', 'bench', 'lab', 'signal', 'record', 'principles', 'contact'];

export function createTerminal({ out, input, prompt, getFiles, openFile, onCwd }) {
  let cwd = '';                         // '' = ~
  const hist = []; let hi = 0;

  /* ------------------------------------------------------------ output */
  const line = (html, cls = '') => { const d = document.createElement('div'); d.className = 'o ' + cls; d.innerHTML = html; out.append(d); return d; };
  const print = (text, cls) => line(esc(text), cls);
  const table = rows => line('<table>' + rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('') + '</table>');
  const cmdLink = (cmd, label = cmd) => `<button class="lnk" type="button" data-cmd="${esc(cmd)}">${esc(label)}</button>`;
  const ps = () => `<span class="ps">bench<span class="p">:</span>~${cwd ? '/' + esc(cwd) : ''}<span class="p"> $</span></span>`;
  const scroll = () => { out.scrollTop = out.scrollHeight; };

  /* ------------------------------------------------------- virtual fs */
  const paths = () => getFiles().map(f => f.path);
  const dirs = () => { const s = new Set(['']); paths().forEach(p => { const parts = p.split('/'); for (let i = 1; i < parts.length; i++) s.add(parts.slice(0, i).join('/')); }); return s; };
  const resolve = arg => {
    if (!arg || arg === '~') return '';
    let parts = arg.startsWith('~/') ? arg.slice(2).split('/') : (cwd ? cwd + '/' + arg : arg).split('/');
    const outp = [];
    for (const p of parts) { if (!p || p === '.') continue; if (p === '..') outp.pop(); else outp.push(p); }
    return outp.join('/');
  };
  const list = dir => {
    const pre = dir ? dir + '/' : '', seen = new Map();
    for (const p of paths()) if (p.startsWith(pre)) { const rest = p.slice(pre.length).split('/'); seen.set(rest[0], rest.length > 1); }
    return [...seen].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  };
  const findFile = arg => {
    const p = resolve(arg);
    return getFiles().find(f => f.path === p) || getFiles().find(f => f.path.endsWith('/' + arg));
  };
  const proj = id => PROJECTS.find(p => p.id === id?.toLowerCase() || p.name.toLowerCase() === id?.toLowerCase());

  /* ----------------------------------------------------------- commands */
  const C = {
    help: { d: 'this list', run() {
      table([
        ['about', 'who this is'], ['projects', 'the work, with links'], ['open &lt;name&gt;', 'open a project dossier or a file'],
        ['project &lt;id&gt;', 'project brief, here in the terminal'], ['lab &lt;system&gt;', 'trace a system in the Architecture Lab'],
        ['stack', 'tools, grouped by job'], ['experience', 'background'], ['contact', 'how to reach me'],
        ['ls · cd · cat · tree · pwd', 'move around the files'], ['goto &lt;section&gt;', 'scroll the page'],
        ['measure', 'live numbers from this page'], ['theme [light|dark]', 'switch theme'], ['history · clear', 'housekeeping']
      ].map(([a, b]) => [`<span class="ok">${a}</span>`, b]));
      print('Tab completes. ↑ ↓ walk history. Ctrl+L clears.', 'dim');
    } },
    about: { d: 'who', run() {
      print('Mustapha Fathiu — Software Engineer.');
      print('Builds complete systems: the interface, and the routing, data and auth underneath it.');
      print('Backend roots in C# / .NET (Walure Capital, Nupat Technologies). Now across the stack.');
      print('B.Sc. Software Engineering, Nile University of Nigeria. Working remotely from Nigeria (UTC+1).', 'dim');
      line(`next: ${cmdLink('projects')} · ${cmdLink('experience')} · ${cmdLink('contact')}`, 'dim');
    } },
    whoami: { d: 'alias', run: () => C.about.run() },
    projects: { d: 'list', run() {
      table(PROJECTS.map(p => [`<span class="ok">${p.id}</span>`, `${esc(p.name)} — ${esc(p.kind)} <span class="dim">· ${esc(p.stack.slice(0, 3).join(', '))}</span> ${cmdLink('open ' + p.id, 'open')}`]));
      print('Client websites: ' + INDEX.map(i => i.name).join(', ') + '.', 'dim');
    } },
    project: { d: 'brief', args: () => PROJECTS.map(p => p.id), run([id]) {
      const p = proj(id);
      if (!p) return print(`project: no project “${id || ''}”. Try: ${PROJECTS.map(p => p.id).join(', ')}`, 'err');
      line(`<span class="ok">${esc(p.name)}</span> — ${esc(p.kind)} <span class="dim">(${esc(p.status)})</span>`);
      print('problem   ' + p.problem);
      print('objective ' + p.objective);
      p.decisions.forEach((d, i) => print(`decision ${i + 1}  ${d.t}: ${d.d}`));
      line(`${cmdLink('open ' + p.id, 'open dossier')}${p.lab ? ' · ' + cmdLink('lab ' + p.lab, 'trace in lab') : ''}${p.bench ? ' · ' + cmdLink('cat ' + p.bench, 'read code') : ''}`, 'dim');
    } },
    open: { d: 'dossier/file', args: () => [...PROJECTS.map(p => p.id), ...paths()], run([arg]) {
      if (!arg) return print('open: what? e.g. open syntap  ·  open profile/engineer.cs', 'err');
      const p = proj(arg);
      if (p) { print(`opening dossier: ${p.name}`, 'ok'); return bus.call('dossier:open', p.id); }
      const f = findFile(arg);
      if (f) { print(`opened ${f.path} in the editor`, 'ok'); return openFile(f.path); }
      const s = SECTIONS.find(s => s === arg); if (s) return C.goto.run([s]);
      print(`open: nothing called “${arg}”`, 'err');
    } },
    lab: { d: 'trace', args: () => SYSTEM_ORDER, run([id, mode]) {
      if (!id || !SYSTEMS[id]) { print('lab: pick a system → ' + SYSTEM_ORDER.join(', '), id ? 'err' : 'dim'); return; }
      print(`Architecture Lab → ${SYSTEMS[id].name}`, 'ok');
      bus.call('lab:show', id, mode || 'trace');
    } },
    stack: { d: 'tools', run() { const f = findFile('profile/stack.yaml'); f ? C.cat.run(['~/profile/stack.yaml']) : null; line(`evidence for each: ${cmdLink('goto signal')}`, 'dim'); } },
    skills: { d: 'alias', run: () => C.stack.run() },
    experience: { d: 'background', run() {
      table([
        ['<span class="ok">now</span>', 'Independent — Syntap, Nuvela, Tablelight, GoodStore, REPEAT; client builds'],
        ['<span class="ok">study</span>', 'B.Sc. Software Engineering · Nile University of Nigeria · since 2024'],
        ['<span class="ok">before</span>', '.NET Developer · Walure Capital'],
        ['', '.NET Developer · Nupat Technologies']
      ]);
      line(`full record: ${cmdLink('cat ~/profile/record.json')} · ${cmdLink('goto record')}`, 'dim');
    } },
    record: { d: 'alias', run: () => C.experience.run() },
    cv: { d: 'cv', run() { print('No CV file is published here. Ask for the current one by email:'); C.contact.run(); } },
    contact: { d: 'reach', run() {
      table([
        ['email', `<a href="mailto:${CONTACT.email}">${CONTACT.email}</a> ${cmdLink('copy email', 'copy')}`],
        ['github', `<a href="${CONTACT.github}" target="_blank" rel="noopener">github.com/bolaji0</a>`],
        ['linkedin', `<a href="${CONTACT.linkedin}" target="_blank" rel="noopener">mustapha-fathiu</a>`]
      ]);
    } },
    email: { d: 'mailto', run() { print('Opening your email app…', 'ok'); location.href = 'mailto:' + CONTACT.email; } },
    copy: { d: 'clipboard', args: () => ['email'], run([what]) { if (what === 'email') { copy(CONTACT.email); print('email copied', 'ok'); } else print('copy: try “copy email”', 'err'); } },
    ls: { d: 'list', run([arg]) {
      const d = resolve(arg || '.');
      if (!dirs().has(d)) return print(`ls: ${arg}: no such directory`, 'err');
      const items = list(d);
      line(items.map(([n, isDir]) => isDir ? `<span class="ok">${esc(n)}/</span>` : cmdLink('cat ' + (d ? d + '/' : '') + n, n)).join('   '));
    } },
    cd: { d: 'dir', run([arg]) {
      const d = resolve(arg || '~');
      if (!dirs().has(d)) return print(`cd: ${arg}: no such directory`, 'err');
      cwd = d; prompt.innerHTML = ps(); onCwd?.(cwd);
    } },
    pwd: { d: 'where', run() { print('~' + (cwd ? '/' + cwd : '')); } },
    tree: { d: 'all files', run() { line(paths().map(p => esc(p)).join('\n'), 'dim'); } },
    cat: { d: 'print', args: () => paths(), async run([arg]) {
      if (!arg) return print('cat: which file?', 'err');
      const f = findFile(arg);
      if (!f) return print(`cat: ${arg}: no such file`, 'err');
      const text = typeof f.content === 'string' ? f.content : await f.load?.();
      if (!text) return print(`cat: ${f.path}: not available in this build`, 'err');
      const lines = text.replace(/\n$/, '').split('\n'), max = 60;
      print(lines.slice(0, max).join('\n'));
      if (lines.length > max) line(`… ${lines.length - max} more lines · ${cmdLink('open ' + f.path, 'open in editor')}`, 'dim');
    } },
    goto: { d: 'scroll', args: () => SECTIONS, run([s]) {
      if (!SECTIONS.includes(s)) return print('goto: ' + SECTIONS.join(' · '), s ? 'err' : 'dim');
      bus.call('goto', s);
    } },
    theme: { d: 'theme', args: () => ['light', 'dark'], run([t]) {
      if (t === 'light' || t === 'dark') bus.call('theme:set', t); else bus.call('theme:toggle');
      print('theme → ' + document.documentElement.dataset.theme, 'ok');
    } },
    measure: { d: 'perf', async run() {
      const s = snapshot();
      const wait = print('sampling frame rate…', 'dim');
      const fps = await measureFps(800);
      wait.remove();
      table([
        ['dom ready', s.dcl != null ? s.dcl + ' ms' : 'n/a'], ['loaded', s.load != null ? s.load + ' ms' : 'n/a'],
        ['LCP', s.lcp != null ? s.lcp + ' ms' : 'n/a'], ['CLS', String(s.cls)],
        ['transferred', s.bytes ? kb(s.bytes) : 'cached'], ['decoded', kb(s.decoded)],
        ['requests', String(s.req)], ['js files', String(s.js)], ['dom nodes', s.nodes.toLocaleString()], ['frame rate', fps + ' fps'],
        ['viewport', `${innerWidth}×${innerHeight} @${devicePixelRatio}x`]
      ].map(([a, b]) => [a, `<span class="ok">${esc(b)}</span>`]));
      print('Source: Performance API in your browser, right now.', 'dim');
    } },
    history: { d: 'past', run() { line(hist.map((h, i) => `${String(i + 1).padStart(3)}  ${esc(h)}`).join('\n') || '(empty)', 'dim'); } },
    clear: { d: 'clear', run() { out.innerHTML = ''; } },
    date: { d: 'date', run() { print(new Date().toString()); } },
    echo: { d: 'echo', run(args) { print(args.join(' ')); } },
    sudo: { d: '', run() { print('Permission denied. This bench runs with least privilege — on purpose.', 'err'); } },
    exit: { d: '', run() { print('Nothing to exit — this is a web page. Try clear, or just scroll on.', 'dim'); } }
  };

  async function exec(raw, { echo = true } = {}) {
    const text = raw.trim();
    if (echo) line(`${ps()} ${esc(text)}`, 'cmd');
    if (!text) return scroll();
    if (hist[hist.length - 1] !== text) hist.push(text);
    hi = hist.length;
    const [name, ...args] = text.split(/\s+/);
    const c = C[name.toLowerCase()];
    if (!c) {
      const near = Object.keys(C).filter(k => k[0] === name[0]?.toLowerCase()).slice(0, 3);
      print(`${name}: command not found.${near.length ? ' Did you mean ' + near.join(', ') + '?' : ''} Type help.`, 'err');
    } else {
      try { await c.run(args); } catch (e) { print(`${name}: ${e.message}`, 'err'); }
    }
    scroll();
  }

  /* ------------------------------------------------------- completion */
  function complete() {
    const v = input.value, parts = v.split(/\s+/);
    let pool, cur;
    if (parts.length <= 1) { pool = Object.keys(C).filter(k => C[k].d); cur = parts[0]; }
    else {
      const c = C[parts[0]]; cur = parts[parts.length - 1];
      pool = c?.args ? c.args() : ['ls', 'cd', 'cat'].includes(parts[0]) ? [...dirs()].filter(Boolean).map(d => d + '/').concat(paths()) : [];
      if (['ls', 'cd', 'cat'].includes(parts[0]) && cwd) pool = pool.filter(p => p.startsWith(cwd + '/')).map(p => p.slice(cwd.length + 1));
    }
    const hits = pool.filter(p => p.startsWith(cur));
    if (hits.length === 1) { parts[parts.length - 1] = hits[0]; input.value = parts.join(' ') + (hits[0].endsWith('/') ? '' : ' '); }
    else if (hits.length > 1) {
      let pre = hits[0]; for (const h of hits) while (!h.startsWith(pre)) pre = pre.slice(0, -1);
      if (pre.length > cur.length) { parts[parts.length - 1] = pre; input.value = parts.join(' '); }
      else { line(`${ps()} ${esc(v)}`, 'cmd'); line(hits.slice(0, 40).map(esc).join('   '), 'dim'); scroll(); }
    }
  }

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); const v = input.value; input.value = ''; exec(v); }
    else if (e.key === 'Tab') { e.preventDefault(); complete(); }
    else if (e.key === 'ArrowUp') { if (hi > 0) { hi--; input.value = hist[hi]; e.preventDefault(); } }
    else if (e.key === 'ArrowDown') { if (hi < hist.length - 1) { hi++; input.value = hist[hi]; } else { hi = hist.length; input.value = ''; } e.preventDefault(); }
    else if (e.key.toLowerCase() === 'l' && e.ctrlKey) { e.preventDefault(); C.clear.run(); }
  });
  out.addEventListener('click', e => { const b = e.target.closest('[data-cmd]'); if (b) exec(b.dataset.cmd); });

  prompt.innerHTML = ps();
  return { exec, print, line, cmdLink };
}
