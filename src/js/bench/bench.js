/* =====================================================================
   The Bench — UI controller.
   Workspaces → index → tabs → editor with margin notes → terminal.
   Desktop: all panes at once (terminal resizable).
   Phone: one pane at a time behind a segmented control.
   ===================================================================== */
import { $, $$, h, esc, bus, fuzzy, markIdx, modKey, whileVisible } from '../core/util.js';
import { WORKSPACES, FILES, SELF_FILES } from './files.js';
import { highlight } from './highlight.js';
import { createTerminal } from './terminal.js';
import { byId } from '../data/projects.js';

const EXT = p => p.split('.').pop();
const BASENAME = p => p.split('/').pop();

/* Self files: the site's own source, published by the build as /assets/self.json */
let selfCache = null;
const loadSelf = () => (selfCache ||= fetch('assets/self.json').then(r => (r.ok ? r.json() : {})).catch(() => ({})));
const ALL = [
  ...FILES,
  ...SELF_FILES.map(f => ({ ...f, provenance: 'source', origin: 'fathiu.com · this page', load: () => loadSelf().then(m => m[f.path] || null) }))
];
const getFile = p => ALL.find(f => f.path === p);

export function init() {
  const root = $('#benchRoot');
  const S = {
    ws: 'profile',
    tabs: ['profile/README.md', 'profile/engineer.cs'],
    active: 'profile/README.md',
    note: -1,
    pane: 'code',
    notes: true,
    term: true
  };
  const mq = matchMedia('(max-width: 760px)');

  /* --------------------------------------------------------- skeleton */
  root.innerHTML = '';
  root.dataset.pane = S.pane;
  const wsBtns = WORKSPACES.map((w, i) => h('button', { type: 'button', role: 'tab', 'data-ws': w.id, title: w.hint, html: `<span class="n">${i + 1}</span>${esc(w.label)}` }));
  const searchBtn = h('button', { class: 'b-search', type: 'button', 'aria-label': 'Quick open a file', html: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3.5 3.5"/></svg><span class="t">Go to file…</span><span class="kbd">${modKey} P</span>` });
  const tNotes = h('button', { type: 'button', 'aria-pressed': 'true', title: 'Toggle margin notes' }, 'notes');
  const tTerm = h('button', { type: 'button', 'aria-pressed': 'true', title: `Toggle terminal (${modKey} \`)` }, 'terminal');
  const bar = h('div', { class: 'b-bar' },
    h('div', { class: 'b-lights', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
    h('div', { class: 'b-ws', role: 'tablist', 'aria-label': 'Workspaces' }, wsBtns),
    searchBtn,
    h('div', { class: 'b-toggles' }, tNotes, tTerm)
  );
  const segBtns = [['files', 'Files'], ['code', 'Code'], ['notes', 'Notes'], ['term', 'Terminal']].map(([id, l]) => h('button', { type: 'button', role: 'tab', 'data-pane': id }, l));
  const seg = h('div', { class: 'b-seg', role: 'tablist', 'aria-label': 'Bench panes' }, segBtns);
  const idx = h('nav', { class: 'b-idx', 'aria-label': 'Files' });
  const tabs = h('div', { class: 'b-tabs', role: 'tablist', 'aria-label': 'Open files' });
  const crumbs = h('div', { class: 'b-crumbs' });
  const code = h('div', { class: 'b-code', tabindex: '0', role: 'region', 'aria-label': 'Code' });
  const ed = h('section', { class: 'b-ed', 'aria-label': 'Editor' }, tabs, crumbs, code);
  const notes = h('aside', { class: 'b-notes', 'aria-label': 'Margin notes' });
  const resize = h('div', { class: 'b-resize', role: 'separator', 'aria-orientation': 'horizontal', 'aria-label': 'Resize terminal', tabindex: '0' });
  const tOut = h('div', { class: 'b-term__out', role: 'log', 'aria-live': 'polite' });
  const tPrompt = h('label', { for: 'termIn' });
  const tIn = h('input', { id: 'termIn', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Terminal input' });
  const chips = ['help', 'projects', 'open nuvela', 'lab tablelight', 'measure'].map(c => h('button', { type: 'button', 'data-cmd': c }, c));
  const term = h('section', { class: 'b-term', 'aria-label': 'Terminal' },
    h('div', { class: 'b-term__head' }, h('span', {}, 'terminal'), h('div', { class: 'chips' }, chips)),
    tOut, h('div', { class: 'b-term__in' }, tPrompt, tIn));
  const st = h('footer', { class: 'b-st' });
  root.append(bar, seg, idx, ed, notes, resize, term, st);

  /* -------------------------------------------------------- terminal */
  const T = createTerminal({ out: tOut, input: tIn, prompt: tPrompt, getFiles: () => ALL, openFile: p => openFile(p) });
  T.line(`<span class="ok">Bench</span> — a terminal over this portfolio. Type ${T.cmdLink('help')}, or try ${T.cmdLink('projects')}, ${T.cmdLink('open nuvela')}, ${T.cmdLink('measure')}.`);
  chips.forEach(c => c.addEventListener('click', () => { T.exec(c.dataset.cmd); if (!mq.matches) tIn.focus(); }));
  term.addEventListener('click', e => { if (e.target === tOut || e.target.closest('.b-term__in')) tIn.focus(); });

  /* ----------------------------------------------------------- render */
  function renderWs() {
    wsBtns.forEach(b => b.setAttribute('aria-selected', String(b.dataset.ws === S.ws)));
    const files = ALL.filter(f => f.path.startsWith(S.ws + '/'));
    const groups = {};
    files.forEach(f => { const rel = f.path.slice(S.ws.length + 1); const d = rel.includes('/') ? rel.split('/')[0] : ''; (groups[d] ||= []).push(f); });
    const tree = h('div', { class: 'b-tree' });
    Object.keys(groups).sort().forEach(d => {
      if (d) tree.append(h('div', { class: 'dir' }, d));
      groups[d].forEach(f => tree.append(h('button', {
        type: 'button', class: d ? 'indent' : '', 'data-path': f.path, 'aria-current': String(f.path === S.active), title: f.title || f.path,
        html: `<span class="ext" data-l="${EXT(f.path)}">${EXT(f.path)}</span>${esc(BASENAME(f.path))}`
      })));
    });
    const blurb = { profile: 'Who I am, as files. Start with README.md.', projects: 'Code from the work. ◆ marks a margin note. Excerpts are real; sketches are labelled.', system: 'This website’s own source, served from the build. The page, inspecting itself.' }[S.ws];
    idx.replaceChildren(h('h3', {}, WORKSPACES.find(w => w.id === S.ws).label), tree, h('p', { class: 'b-proj' }, blurb));
  }

  function renderTabs() {
    tabs.replaceChildren(...S.tabs.map(p => {
      const t = h('div', { class: 'b-tab', role: 'tab', 'aria-selected': String(p === S.active), tabindex: p === S.active ? '0' : '-1', 'data-path': p, title: p },
        h('span', { class: 'ext', 'data-l': EXT(p) }, EXT(p)), BASENAME(p),
        h('button', { class: 'x', type: 'button', 'aria-label': `Close ${BASENAME(p)}`, 'data-close': p }, '×'));
      return t;
    }));
    tabs.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  let renderToken = 0;
  async function renderEditor() {
    const tok = ++renderToken;
    const f = getFile(S.active);
    if (!f) {
      crumbs.replaceChildren();
      code.innerHTML = `<div class="empty"><div>No file open.<br>Pick one from the index, or press <span class="kbd">${modKey}</span> <span class="kbd">P</span>.</div></div>`;
      notes.replaceChildren(h('h3', {}, 'Notes'), h('p', { class: 'insp-empty' }, 'Margin notes appear here.'));
      renderStatus(null, 0); return;
    }
    crumbs.innerHTML = `~/${f.path.split('/').map(esc).join(' <span aria-hidden="true">›</span> ')}<span class="prov" data-p="${f.provenance}" title="${provTitle(f.provenance)}">${f.provenance}</span>`;
    let text = f.content;
    if (text == null) { code.innerHTML = '<div class="empty">Loading source…</div>'; text = await f.load(); if (tok !== renderToken) return; }
    if (text == null) { code.innerHTML = '<div class="empty">This file is published with the built site. Run the production build to see it here.</div>'; renderNotes(f, []); renderStatus(f, 0); return; }
    const lines = highlight(text, EXT(f.path) === 'mjs' ? 'js' : EXT(f.path));
    const noteLines = (f.notes || []).map(n => ({ ...n, line: Math.max(0, text.split('\n').findIndex(l => l.includes(n.match))) }));
    const byLine = new Map(noteLines.map((n, i) => [n.line, i]));
    const gut = lines.map((_, i) => `<span>${byLine.has(i) ? `<button type="button" data-note="${byLine.get(i)}" aria-label="Note on line ${i + 1}">◆</button>` : ''}${i + 1}</span>`).join('');
    code.innerHTML = `<div class="ln-wrap"><div class="gut" aria-hidden="false">${gut}</div><pre><code>${lines.map((l, i) => `<span class="l" data-l="${i}">${l || ' '}</span>`).join('')}</code></pre></div>`;
    code.scrollTop = 0; code.scrollLeft = 0;
    S.note = -1;
    renderNotes(f, noteLines);
    renderStatus(f, lines.length);
  }

  const provTitle = p => ({ excerpt: 'Copied from a public repository', sketch: 'Reconstructed to explain the design — production source is private', doc: 'Written for this portfolio', source: 'This website’s own source' }[p] || '');

  function renderNotes(f, noteLines) {
    const kids = [h('h3', {}, h('span', {}, 'Margin notes'), h('span', {}, String(noteLines.length))), h('p', { class: 'b-file-title' }, f.title || BASENAME(f.path))];
    if (f.origin) kids.push(h('p', { class: 'label' }, 'Source: ', h('b', {}, f.origin)));
    noteLines.forEach((n, i) => kids.push(h('button', { type: 'button', class: 'b-note', 'data-note': i, html: `<b>line ${n.line + 1}</b>${esc(n.text)}` })));
    if (!noteLines.length) kids.push(h('p', { class: 'insp-empty' }, f.provenance === 'source' ? 'Read it straight — this is the code running the page you are on.' : 'No notes on this one.'));
    const p = f.project && byId(f.project);
    if (p) kids.push(h('div', { class: 'b-related' },
      h('button', { type: 'button', 'data-dossier': p.id }, h('span', {}, `${p.name} dossier`), '→'),
      p.lab ? h('button', { type: 'button', 'data-lab': p.lab }, h('span', {}, 'Trace it in the Lab'), '→') : null));
    notes.replaceChildren(...kids);
    notes._lines = noteLines;
    segBtns[2].innerHTML = `Notes<span class="c">${noteLines.length || ''}</span>`;
  }

  function renderStatus(f, n) {
    st.innerHTML = `<span class="live"><span class="status-dot" aria-hidden="true"></span>bench</span><span>${f ? esc(f.path) : '—'}</span>
      <span class="r"><span>${f ? EXT(f.path).toUpperCase() : ''}</span><span>${n} lines</span><span>${f?.notes?.length || 0} notes</span><span>UTF-8</span></span>`;
  }

  function render() { renderWs(); renderTabs(); renderEditor(); }

  /* ---------------------------------------------------------- actions */
  function openFile(path, { focus = false } = {}) {
    const f = getFile(path);
    if (!f) return false;
    S.ws = path.split('/')[0];
    if (!S.tabs.includes(path)) S.tabs.push(path);
    S.active = path;
    render();
    if (mq.matches) setPane('code');
    if (focus) code.focus({ preventScroll: true });
    return true;
  }
  function closeTab(path) {
    const i = S.tabs.indexOf(path); if (i < 0) return;
    S.tabs.splice(i, 1);
    if (S.active === path) S.active = S.tabs[Math.min(i, S.tabs.length - 1)] || null;
    render();
  }
  function cycle(d) {
    if (!S.tabs.length) return;
    const i = (S.tabs.indexOf(S.active) + d + S.tabs.length) % S.tabs.length;
    S.active = S.tabs[i]; S.ws = S.active.split('/')[0]; render();
  }
  function selectNote(i, scrollCode = true) {
    const list = notes._lines || []; if (!list[i]) return;
    S.note = i;
    $$('.l.hl', code).forEach(l => l.classList.remove('hl'));
    $$('.gut button', code).forEach(b => b.classList.toggle('on', +b.dataset.note === i));
    $$('.b-note', notes).forEach(b => b.classList.toggle('on', +b.dataset.note === i));
    const ln = $(`.l[data-l="${list[i].line}"]`, code);
    ln?.classList.add('hl');
    if (scrollCode && ln) code.scrollTo({ top: Math.max(0, ln.offsetTop - code.clientHeight / 3), behavior: 'smooth' });
    $(`.b-note[data-note="${i}"]`, notes)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function setPane(p) {
    S.pane = p; root.dataset.pane = p;
    segBtns.forEach(b => b.setAttribute('aria-selected', String(b.dataset.pane === p)));
  }
  function toggle(which) {
    S[which] = !S[which];
    root.classList.toggle(which === 'notes' ? 'no-notes' : 'no-term', !S[which]);
    (which === 'notes' ? tNotes : tTerm).setAttribute('aria-pressed', String(S[which]));
  }
  function focusTerm() {
    if (!S.term) toggle('term');
    if (mq.matches) setPane('term');
    root.scrollIntoView({ behavior: 'smooth', block: mq.matches ? 'start' : 'center' });
    setTimeout(() => tIn.focus({ preventScroll: true }), 350);
  }

  /* ------------------------------------------------------ quick open */
  let qo = null;
  function quickOpen() {
    if (mq.matches) setPane('code');
    if (qo) { qo.querySelector('input').focus(); return; }
    const inp = h('input', { type: 'text', placeholder: 'Type a file name…', 'aria-label': 'Quick open', autocomplete: 'off', spellcheck: 'false' });
    const lst = h('div', { role: 'listbox' });
    qo = h('div', { class: 'palette__box', style: 'position:absolute;z-index:5;left:50%;top:44px;transform:translateX(-50%);margin:0;width:min(520px,92%);animation:none' },
      h('div', { class: 'palette__top' }, inp, h('span', { class: 'kbd' }, 'esc')), h('div', { class: 'palette__list' }, lst));
    let sel = 0, shown = [];
    const draw = () => {
      const q = inp.value.trim();
      shown = ALL.map(f => ({ f, m: fuzzy(q, f.path) })).filter(x => x.m).sort((a, b) => b.m.score - a.m.score).slice(0, 10);
      sel = Math.min(sel, shown.length - 1);
      lst.innerHTML = shown.map((x, i) => `<div class="palette__item" role="option" data-i="${i}" aria-selected="${i === sel}"><span class="ext" data-l="${EXT(x.f.path)}">${EXT(x.f.path)}</span><span class="pi-t">${markIdx(x.f.path, x.m.idx)}</span><span class="pi-k">${x.f.provenance}</span></div>`).join('') || '<div class="palette__empty">No file matches.</div>';
    };
    const done = (pick) => { const x = shown[pick]; qo.remove(); qo = null; if (x) openFile(x.f.path, { focus: true }); };
    inp.addEventListener('input', () => { sel = 0; draw(); });
    inp.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % shown.length; draw(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + shown.length) % shown.length; draw(); }
      else if (e.key === 'Enter') { e.preventDefault(); done(sel); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); qo.remove(); qo = null; code.focus(); }
    });
    inp.addEventListener('blur', () => setTimeout(() => { if (qo && !qo.contains(document.activeElement)) { qo.remove(); qo = null; } }, 150));
    lst.addEventListener('pointerdown', e => { const it = e.target.closest('[data-i]'); if (it) { e.preventDefault(); done(+it.dataset.i); } });
    ed.style.position = 'relative'; ed.append(qo); draw(); inp.focus();
  }

  /* ----------------------------------------------------------- events */
  wsBtns.forEach(b => b.addEventListener('click', () => {
    S.ws = b.dataset.ws; renderWs();
    const first = S.tabs.find(t => t.startsWith(S.ws + '/')) || ALL.find(f => f.path.startsWith(S.ws + '/'))?.path;
    if (first) openFile(first);
    if (mq.matches) setPane('files');
  }));
  $('[role="tablist"]', bar).addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const i = wsBtns.indexOf(document.activeElement); if (i < 0) return;
    const n = wsBtns[(i + (e.key === 'ArrowRight' ? 1 : -1) + wsBtns.length) % wsBtns.length]; n.focus(); n.click();
  });
  idx.addEventListener('click', e => { const b = e.target.closest('[data-path]'); if (b) openFile(b.dataset.path); });
  tabs.addEventListener('click', e => {
    const x = e.target.closest('[data-close]'); if (x) { e.stopPropagation(); closeTab(x.dataset.close); return; }
    const t = e.target.closest('[data-path]'); if (t) { S.active = t.dataset.path; S.ws = S.active.split('/')[0]; render(); }
  });
  tabs.addEventListener('auxclick', e => { const t = e.target.closest('[data-path]'); if (t && e.button === 1) closeTab(t.dataset.path); });
  tabs.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); cycle(e.key === 'ArrowRight' ? 1 : -1); tabs.querySelector('[aria-selected="true"]')?.focus(); }
    if (e.key === 'Delete') { closeTab(S.active); }
  });
  code.addEventListener('click', e => { const b = e.target.closest('[data-note]'); if (b) selectNote(+b.dataset.note); });
  notes.addEventListener('click', e => {
    const b = e.target.closest('.b-note'); if (b) { selectNote(+b.dataset.note); if (mq.matches) setPane('code'); }
  });
  segBtns.forEach(b => b.addEventListener('click', () => setPane(b.dataset.pane)));
  searchBtn.addEventListener('click', quickOpen);
  tNotes.addEventListener('click', () => toggle('notes'));
  tTerm.addEventListener('click', () => toggle('term'));

  // terminal resize (pointer + keyboard)
  const setTermH = px => root.style.setProperty('--term-h', Math.round(Math.max(110, Math.min(root.clientHeight * 0.65, px))) + 'px');
  resize.addEventListener('pointerdown', e => {
    resize.setPointerCapture(e.pointerId); resize.classList.add('drag');
    const startY = e.clientY, startH = term.getBoundingClientRect().height;
    const mv = ev => setTermH(startH + (startY - ev.clientY));
    const up = () => { resize.classList.remove('drag'); resize.removeEventListener('pointermove', mv); resize.removeEventListener('pointerup', up); };
    resize.addEventListener('pointermove', mv); resize.addEventListener('pointerup', up);
  });
  resize.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); setTermH(term.getBoundingClientRect().height + (e.key === 'ArrowUp' ? 24 : -24)); }
  });

  // shortcuts: active while the bench is on screen, or focus is inside it
  let onScreen = false;
  whileVisible(root, () => { onScreen = true; }, () => { onScreen = false; });
  addEventListener('keydown', e => {
    const inside = root.contains(document.activeElement);
    if (!onScreen && !inside) return;
    if (document.querySelector('dialog[open]')) return;
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'p') { e.preventDefault(); quickOpen(); }
    else if (mod && e.key === '`') { e.preventDefault(); focusTerm(); }
    else if (e.altKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && inside) { e.preventDefault(); cycle(e.key === 'ArrowRight' ? 1 : -1); }
    else if (e.altKey && e.key.toLowerCase() === 'w' && inside) { e.preventDefault(); closeTab(S.active); }
    else if (inside && document.activeElement === code && (e.key === 'n' || e.key === 'N')) {
      const n = (notes._lines || []).length; if (n) selectNote((S.note + (e.key === 'N' ? -1 : 1) + n) % n);
    }
  });

  /* --------------------------------------------------------- bus API */
  const show = () => root.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: mq.matches ? 'start' : 'center' });
  bus.on('bench:open', path => { if (openFile(path)) show(); });
  bus.on('bench:focusTerm', focusTerm);

  setPane(mq.matches ? 'code' : 'code');
  render();
}
