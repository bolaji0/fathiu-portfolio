import { $, $$, bus, fuzzy, markIdx, esc, copy, modKey } from './util.js';
import { PROJECTS, CONTACT } from '../data/projects.js';

/* Command palette: one place to reach every section, project, file and action.
   Shares its command bus with the Bench terminal. */
const SECTIONS = [
  ['index', 'Index', 'top of the page'], ['about', 'About'], ['work', 'Work'], ['bench', 'Bench', 'workstation'],
  ['lab', 'Architecture Lab'], ['signal', 'Engineering Signal', 'skills'], ['record', 'Record', 'experience'],
  ['principles', 'Principles'], ['contact', 'Contact']
];

function items(FILES, SYSTEMS, SYSTEM_ORDER) {
  const out = [];
  SECTIONS.forEach(([id, t, k]) => out.push({ g: 'Go to', t, k: k || '', ico: '#', run: () => bus.call('goto', id) }));
  PROJECTS.forEach(p => out.push({ g: 'Projects', t: p.name, k: p.kind, ico: p.code.slice(0, 2), run: () => bus.call('dossier:open', p.id) }));
  SYSTEM_ORDER.forEach(id => out.push({ g: 'Architecture', t: `Trace ${SYSTEMS[id].name}`, k: 'lab', ico: '⌁', run: () => bus.call('lab:show', id, 'trace') }));
  FILES.forEach(f => out.push({ g: 'Bench files', t: f.path, k: f.provenance, ico: f.lang, run: () => bus.call('bench:open', f.path) }));
  out.push(
    { g: 'Actions', t: 'Toggle theme', k: 'light / dark', ico: '◐', run: () => bus.call('theme:toggle') },
    { g: 'Actions', t: 'Open the terminal', k: `${modKey} \``, ico: '>_', run: () => bus.call('bench:focusTerm') },
    { g: 'Actions', t: 'Copy email address', k: CONTACT.email, ico: '@', run: () => copy(CONTACT.email) },
    { g: 'Actions', t: 'Write an email', k: 'mailto', ico: '✉', run: () => { location.href = 'mailto:' + CONTACT.email; } },
    { g: 'Actions', t: 'GitHub', k: 'github.com/bolaji0', ico: 'gh', run: () => open(CONTACT.github, '_blank', 'noopener') },
    { g: 'Actions', t: 'LinkedIn', k: 'profile', ico: 'in', run: () => open(CONTACT.linkedin, '_blank', 'noopener') },
    { g: 'Actions', t: 'Measure this page', k: 'performance', ico: '∿', run: () => bus.call('goto', 'rt-title') },
    { g: 'Actions', t: 'Toggle reduced motion', k: 'accessibility', ico: '≋', run: () => bus.call('motion:toggle') }
  );
  return out;
}

export function initPalette() {
  const dlg = $('#palette'), input = $('#paletteInput'), list = $('#paletteList');
  let ALL = null;
  const loadItems = () => ALL ? Promise.resolve() : Promise.all([import('../bench/files.js'), import('../data/architectures.js')])
    .then(([f, a]) => { ALL = items(f.FILES, a.SYSTEMS, a.SYSTEM_ORDER); });
  (window.requestIdleCallback || setTimeout)(() => loadItems(), { timeout: 4000 });
  let shown = [], sel = 0, lastFocus = null;

  const render = () => {
    const q = input.value.trim();
    if (!q) shown = ALL.map(it => ({ it, idx: [] }));
    else shown = ALL.map(it => {
      const t = fuzzy(q, it.t);
      if (t) return { it, idx: t.idx, s: t.score + 10 + (t.idx[0] === 0 ? 8 : 0) };
      const m = fuzzy(q, it.t + ' ' + it.k); return m && { it, idx: m.idx.filter(i => i < it.t.length), s: m.score };
    })
      .filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 30);
    sel = Math.min(sel, Math.max(0, shown.length - 1));
    if (!shown.length) { list.innerHTML = `<div class="palette__empty">Nothing matches “${esc(q)}”. Try a project name, a file, or “theme”.</div>`; input.removeAttribute('aria-activedescendant'); return; }
    let html = '', g = null;
    shown.forEach(({ it, idx }, i) => {
      if (!q && it.g !== g) { g = it.g; html += `<div class="palette__group label" role="presentation">${esc(g)}</div>`; }
      html += `<div class="palette__item" role="option" id="pi-${i}" data-i="${i}" aria-selected="${i === sel}">
        <span class="pi-ico" aria-hidden="true">${esc(it.ico)}</span><span class="pi-t">${markIdx(it.t, idx)}${q ? `<small>${esc(it.g)}</small>` : ''}</span><span class="pi-k">${esc(it.k)}</span></div>`;
    });
    list.innerHTML = html;
    input.setAttribute('aria-activedescendant', 'pi-' + sel);
  };
  const move = d => {
    if (!shown.length) return;
    sel = (sel + d + shown.length) % shown.length;
    $$('.palette__item', list).forEach(el => el.setAttribute('aria-selected', String(+el.dataset.i === sel)));
    input.setAttribute('aria-activedescendant', 'pi-' + sel);
    $(`#pi-${sel}`, list)?.scrollIntoView({ block: 'nearest' });
  };
  const run = i => { const s = shown[i]; if (!s) return; close(false); s.it.run(); };

  const openP = async (q = '') => {
    if (dlg.open) return;
    lastFocus = document.activeElement;
    await loadItems();
    input.value = q; sel = 0; render();
    dlg.showModal();
    input.focus();
  };
  const close = (restore = true) => { if (!dlg.open) return; dlg.close(); if (restore) lastFocus?.focus?.(); };

  input.addEventListener('input', () => { sel = 0; render(); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
    else if (e.key === 'Tab') { e.preventDefault(); move(e.shiftKey ? -1 : 1); }
  });
  list.addEventListener('pointermove', e => { const el = e.target.closest('.palette__item'); if (el && +el.dataset.i !== sel) { sel = +el.dataset.i; move(0); } });
  list.addEventListener('click', e => { const el = e.target.closest('.palette__item'); if (el) run(+el.dataset.i); });
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });

  $$('[data-open-palette]').forEach(b => b.addEventListener('click', () => openP()));
  addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); dlg.open ? close() : openP(); }
    else if (e.key === '/' && !dlg.open && !e.target.closest('input,textarea,select,[contenteditable]')) { e.preventDefault(); openP(); }
  });
  bus.on('palette:open', openP);
}
