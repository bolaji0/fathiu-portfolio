/* =====================================================================
   Architecture Lab
   Three levels of exploration over the same diagram:
     Explore   — select a component, see its role and connections
     Trace     — follow a request edge by edge, with a moving packet
     Decisions — see where the key engineering decisions sit
   Only edges that matter right now animate, and only while on screen.
   ===================================================================== */
import { $, $$, h, esc, bus, prefersReduced, whileVisible } from '../core/util.js';
import { SYSTEMS, SYSTEM_ORDER } from '../data/architectures.js';
import { layout, edgePath } from './layout.js';

const NS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}) => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); return el; };

/* Render a diagram into an <svg>. Returns lookups for interaction. */
export function draw(svg, sys, orient) {
  const L = layout(sys, orient);
  svg.setAttribute('viewBox', `0 0 ${L.W} ${L.H}`);
  svg.replaceChildren();
  const gL = s('g'), gE = s('g'), gF = s('g'), gT = s('g'), gN = s('g');
  L.lanes.forEach((ln, i) => {
    if (orient === 'h' && i > 0) gL.append(s('line', { class: 'ln-lane', x1: ln.x, y1: 8, x2: ln.x, y2: L.H - 8 }));
    if (orient === 'v' && i > 0) gL.append(s('line', { class: 'ln-lane', x1: 0, y1: ln.y, x2: L.W, y2: ln.y }));
    const t = s('text', { class: 'tx-lane', x: ln.lx, y: ln.ly }); t.textContent = ln.label; gL.append(t);
  });
  const nodes = Object.fromEntries(L.nodes.map(n => [n.id, n]));
  const edges = sys.edges.map(([f, t, label, st]) => {
    const d = edgePath(nodes[f], nodes[t]);
    const p = s('path', { class: 'edge' + (st === 'planned' ? ' planned' : ''), d, 'marker-end': 'url(#arw)' });
    const fl = s('path', { class: 'edge-flow', d });
    gE.append(p); gF.append(fl);
    let lbl = null;
    if (orient === 'h' && label) { lbl = s('text', { class: 'edge-lbl', 'text-anchor': 'middle' }); lbl.textContent = label; gT.append(lbl); }
    return { f, t, label, path: p, flow: fl, lbl };
  });
  L.nodes.forEach(n => {
    const g = s('g', { class: `node ${n.status}`, tabindex: '0', role: 'button', 'data-id': n.id, 'aria-label': `${n.label} — ${n.sub}. ${n.status}.` });
    g.append(s('rect', { class: 'box', x: n.cx - n.w / 2, y: n.cy - n.h / 2, width: n.w, height: n.h, rx: 6 }));
    g.append(s('circle', { class: 'dot', cx: n.cx - n.w / 2 + 12, cy: n.cy - 8, r: 3.2 }));
    const t1 = s('text', { class: 't1', x: n.cx - n.w / 2 + 22, y: n.cy - 3.5 }); t1.textContent = n.label;
    const t2 = s('text', { class: 't2', x: n.cx - n.w / 2 + 12, y: n.cy + 15 }); const max = Math.floor((n.w - 22) / 6.3); t2.textContent = n.sub.length > max ? n.sub.slice(0, max - 1) + '…' : n.sub;
    g.append(t1, t2);
    if (n.status === 'absent') g.append(s('path', { d: `M${n.cx - n.w / 2 + 6},${n.cy + n.h / 2 - 6} L${n.cx + n.w / 2 - 6},${n.cy - n.h / 2 + 6}`, stroke: 'var(--text-3)', 'stroke-dasharray': '2 4' }));
    gN.append(g); n.el = g;
  });
  const defs = s('defs');
  const mk = s('marker', { id: 'arw', viewBox: '0 0 8 8', refX: 7, refY: 4, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' });
  mk.append(s('path', { d: 'M0,1 L7,4 L0,7', fill: 'none', stroke: 'var(--text-3)', 'stroke-width': 1.2 }));
  defs.append(mk);
  svg.append(defs, gL, gE, gF, gT, gN);
  // label positions need geometry
  edges.forEach(e => { if (!e.lbl) return; const len = e.path.getTotalLength(), p = e.path.getPointAtLength(len / 2); e.lbl.setAttribute('x', p.x); e.lbl.setAttribute('y', p.y - 6); });
  return { L, nodes, edges, packetLayer: gN };
}

export function init() {
  const root = $('#labRoot');
  const mqV = matchMedia('(max-width: 700px)');
  const S = { id: 'syntap', mode: 'explore', sel: null, trace: 0, step: -1, playing: false, dec: -1 };

  root.replaceChildren();
  const sysBtns = SYSTEM_ORDER.map(id => h('button', { type: 'button', 'data-sys': id, 'aria-pressed': 'false' }, SYSTEMS[id].name));
  const modeBtns = [['explore', 'Explore'], ['trace', 'Trace a request'], ['decisions', 'Decisions']].map(([m, l]) => h('button', { type: 'button', 'data-mode': m, 'aria-pressed': 'false' }, l));
  const summary = h('p', { class: 'lab__summary' });
  const svg = s('svg', { class: 'lab__svg', role: 'group', 'aria-label': 'System diagram' });
  const legend = h('div', { class: 'lab__legend', 'aria-hidden': 'true', html: '<span><i class="lg lg--built"></i>built</span><span><i class="lg lg--dev"></i>in development</span><span><i class="lg lg--planned"></i>planned</span><span><i class="lg lg--external"></i>external</span><span><i class="lg lg--absent"></i>deliberately absent</span>' });
  const insp = h('aside', { class: 'lab__insp', 'aria-live': 'polite', 'aria-label': 'Inspector' });
  root.append(
    h('div', { class: 'lab__bar' }, h('div', { class: 'seg', role: 'group', 'aria-label': 'System' }, sysBtns), h('div', { class: 'seg lab__modes', role: 'group', 'aria-label': 'Mode' }, modeBtns)),
    h('div', { class: 'lab__body' }, h('div', { class: 'lab__stage' }, summary, svg, legend), insp)
  );

  let D = null, timer = null, packetRaf = 0;
  const sys = () => SYSTEMS[S.id];
  const orient = () => (mqV.matches ? 'v' : 'h');

  function rebuild() {
    D = draw(svg, sys(), orient());
    summary.textContent = sys().summary;
    sysBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sys === S.id)));
    applyState();
  }

  function clearFocus() {
    root.classList.remove('has-focus');
    Object.values(D.nodes).forEach(n => n.el.classList.remove('sel', 'rel'));
    D.edges.forEach(e => { e.path.classList.remove('rel'); e.lbl?.classList.remove('rel'); e.flow.classList.remove('on'); });
    $$('.callout', svg).forEach(c => c.remove());
  }
  function focusNodes(ids, edgeFilter) {
    root.classList.add('has-focus');
    ids.forEach(id => D.nodes[id]?.el.classList.add('rel'));
    D.edges.forEach(e => { if (edgeFilter(e)) { e.path.classList.add('rel'); e.lbl?.classList.add('rel'); e.flow.classList.add('on'); } });
  }
  const findEdge = (a, b) => D.edges.find(e => (e.f === a && e.t === b) || (e.f === b && e.t === a));

  function applyState() {
    clearFocus(); stopPacket();
    modeBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === S.mode)));
    if (S.mode === 'explore') {
      if (S.sel) {
        const rel = new Set([S.sel]);
        D.edges.forEach(e => { if (e.f === S.sel) rel.add(e.t); if (e.t === S.sel) rel.add(e.f); });
        focusNodes([...rel], e => e.f === S.sel || e.t === S.sel);
        D.nodes[S.sel].el.classList.add('sel');
      }
      renderExplore();
    } else if (S.mode === 'trace') {
      const tr = sys().traces[S.trace];
      if (S.step >= 0) {
        const [a, b] = tr.steps[S.step];
        focusNodes([a, b], e => e === findEdge(a, b));
        D.nodes[b].el.classList.add('sel');
        runPacket(a, b);
      }
      renderTrace();
    } else {
      const d = sys().decisions[S.dec];
      if (d) {
        focusNodes(d.nodes, e => d.nodes.includes(e.f) && d.nodes.includes(e.t));
        d.nodes.forEach((id, i) => callout(D.nodes[id], String(S.dec + 1)));
      }
      renderDecisions();
    }
  }

  function callout(n, text) {
    const g = s('g', { class: 'callout' });
    const x = n.cx + n.w / 2 - 10, y = n.cy - n.h / 2 - 8;
    g.append(s('rect', { x: x - 9, y: y - 8, width: 18, height: 16, rx: 3 }));
    const t = s('text', { x, y: y + 3.5, 'text-anchor': 'middle' }); t.textContent = text; g.append(t);
    svg.append(g);
  }

  /* packet: a dot travelling the current edge */
  function runPacket(a, b) {
    const e = findEdge(a, b); if (!e) return;
    const reverse = e.f !== a, len = e.path.getTotalLength();
    const dot = s('circle', { class: 'packet', r: 4.5 }), ring = s('circle', { class: 'packet-ring', r: 9 });
    svg.append(ring, dot);
    if (prefersReduced()) { const p = e.path.getPointAtLength(reverse ? 0 : len); dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y); ring.remove(); return; }
    const t0 = performance.now(), dur = 1100;
    const f = now => {
      let u = Math.min(1, (now - t0) / dur); u = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      const p = e.path.getPointAtLength(len * (reverse ? 1 - u : u));
      dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y); ring.setAttribute('cx', p.x); ring.setAttribute('cy', p.y);
      ring.setAttribute('r', 6 + 6 * Math.sin(u * Math.PI));
      if (u < 1) packetRaf = requestAnimationFrame(f); else ring.remove();
    };
    packetRaf = requestAnimationFrame(f);
  }
  function stopPacket() { cancelAnimationFrame(packetRaf); $$('.packet,.packet-ring', svg).forEach(p => p.remove()); }

  /* ------------------------------------------------------ inspectors */
  function renderExplore() {
    if (!S.sel) {
      insp.replaceChildren(
        h('p', { class: 'label' }, 'Inspector'),
        h('p', { class: 'insp-empty', html: `Select any component in the diagram${matchMedia('(hover:hover)').matches ? ' — or tab to it and press <span class="kbd">Enter</span>' : ''}.` }),
        h('div', { class: 'insp' }, h('dl', {}, h('div', {}, h('dt', { class: 'label' }, 'Components'), h('dd', {}, sys().nodes.map(n => h('button', { type: 'button', 'data-pick': n.id }, n.label)))))),
        h('button', { type: 'button', class: 'btn', 'data-go': 'trace' }, 'Trace a request →')
      );
      return;
    }
    const n = sys().nodes.find(x => x.id === S.sel);
    const out = sys().edges.filter(e => e[0] === n.id), inc = sys().edges.filter(e => e[1] === n.id);
    const nm = id => sys().nodes.find(x => x.id === id).label;
    const conn = (list, k) => list.map(e => h('button', { type: 'button', 'data-pick': e[k] }, `${nm(e[k])}${e[2] ? ' · ' + e[2] : ''}`));
    insp.replaceChildren(h('div', { class: 'insp' },
      h('p', { class: 'label' }, sys().lanes[n.lane]),
      h('h3', {}, n.label),
      h('span', { class: 'st' }, h('span', { class: 'status-dot' + (n.status === 'planned' || n.status === 'dev' ? ' status-dot--progress' : ''), style: n.status === 'external' || n.status === 'absent' ? 'background:none;border:1px solid var(--text-3);box-shadow:none' : '' }), n.status === 'absent' ? 'deliberately absent' : n.status === 'dev' ? 'in development' : n.status),
      h('p', { style: 'margin-top:14px' }, n.role),
      h('dl', { style: 'margin-top:16px' },
        n.tech.length ? h('div', {}, h('dt', { class: 'label' }, 'Technology'), h('dd', {}, n.tech.map(t => h('span', { class: 'chip' }, t)))) : null,
        inc.length ? h('div', {}, h('dt', { class: 'label' }, 'Receives from'), h('dd', {}, conn(inc, 0))) : null,
        out.length ? h('div', {}, h('dt', { class: 'label' }, 'Sends to'), h('dd', {}, conn(out, 1))) : null
      )
    ), h('button', { type: 'button', class: 'btn btn--ghost', 'data-pick': '' }, 'Clear selection'));
  }

  function renderTrace() {
    const traces = sys().traces, tr = traces[S.trace];
    const steps = h('ol', { class: 'trace-steps' }, tr.steps.map(([, , text], i) =>
      h('li', { class: i < S.step ? 'done' : i === S.step ? 'cur' : '', 'data-step': i, tabindex: '0', role: 'button', 'aria-current': i === S.step ? 'step' : null }, text)));
    const play = h('button', { type: 'button', class: 'btn btn--solid', 'data-ctl': 'play' }, S.playing ? 'Pause' : S.step >= tr.steps.length - 1 ? 'Replay' : S.step < 0 ? 'Play trace' : 'Resume');
    insp.replaceChildren(h('div', { class: 'trace-panel' },
      traces.length > 1 ? h('div', { class: 'seg', role: 'group', 'aria-label': 'Traces' }, traces.map((t, i) => h('button', { type: 'button', 'data-trace': i, 'aria-pressed': String(i === S.trace) }, t.title))) : h('p', { class: 'label' }, 'Trace'),
      h('p', { class: 'tp-title' }, tr.title),
      steps,
      h('div', { class: 'trace-ctl' }, h('button', { type: 'button', class: 'btn', 'data-ctl': 'prev', 'aria-label': 'Previous step', disabled: S.step <= 0 }, '←'), play, h('button', { type: 'button', class: 'btn', 'data-ctl': 'next', 'aria-label': 'Next step', disabled: S.step >= tr.steps.length - 1 }, '→')),
      h('p', { class: 'label' }, `step ${Math.max(0, S.step + 1)} of ${tr.steps.length} · ← → keys work here`)
    ));
  }

  function renderDecisions() {
    insp.replaceChildren(h('p', { class: 'label' }, 'Where the decisions sit'),
      h('div', { class: 'dec-list' }, sys().decisions.map((d, i) => h('button', { type: 'button', 'data-dec': i, 'aria-pressed': String(i === S.dec) }, h('b', {}, `${i + 1}. ${d.title}`), h('span', {}, d.text)))),
      h('p', { class: 'insp-empty' }, 'Selecting a decision marks the components it lives in.'));
  }

  /* ---------------------------------------------------------- control */
  function setSystem(id) { if (!SYSTEMS[id]) return; stop(); S.id = id; S.sel = null; S.step = -1; S.trace = 0; S.dec = sys().decisions.length ? 0 : -1; if (S.mode !== 'decisions') S.dec = -1; rebuild(); }
  function setMode(m) { stop(); S.mode = m; S.sel = null; S.step = -1; S.dec = m === 'decisions' ? 0 : -1; applyState(); }
  function stepTo(i) { const n = sys().traces[S.trace].steps.length; S.step = Math.max(0, Math.min(n - 1, i)); applyState(); }
  function play() {
    const n = sys().traces[S.trace].steps.length;
    if (S.step >= n - 1) S.step = -1;
    S.playing = true; stepTo(S.step + 1);
    timer = setInterval(() => { if (S.step >= n - 1) { stop(); renderTrace(); return; } stepTo(S.step + 1); }, prefersReduced() ? 2600 : 2000);
  }
  function stop() { S.playing = false; clearInterval(timer); }

  root.addEventListener('click', e => {
    const t = e.target;
    const sysB = t.closest('[data-sys]'); if (sysB) return setSystem(sysB.dataset.sys);
    const mB = t.closest('[data-mode]'); if (mB) return setMode(mB.dataset.mode);
    const go = t.closest('[data-go]'); if (go) return setMode(go.dataset.go);
    const node = t.closest('.node');
    if (node) { if (S.mode !== 'explore') { stop(); S.mode = 'explore'; } S.sel = S.sel === node.dataset.id ? null : node.dataset.id; return applyState(); }
    const pick = t.closest('[data-pick]'); if (pick) { S.sel = pick.dataset.pick || null; return applyState(); }
    const tr = t.closest('[data-trace]'); if (tr) { stop(); S.trace = +tr.dataset.trace; S.step = -1; return applyState(); }
    const stp = t.closest('[data-step]'); if (stp) { stop(); return stepTo(+stp.dataset.step); }
    const ctl = t.closest('[data-ctl]');
    if (ctl) { const c = ctl.dataset.ctl; if (c === 'play') { S.playing ? (stop(), renderTrace()) : play(); } else { stop(); stepTo(S.step + (c === 'next' ? 1 : -1)); } return; }
    const dec = t.closest('[data-dec]'); if (dec) { S.dec = +dec.dataset.dec; return applyState(); }
    if (t === svg || t.closest('.lab__svg') && !t.closest('.node')) { if (S.mode === 'explore' && S.sel) { S.sel = null; applyState(); } }
  });
  root.addEventListener('keydown', e => {
    const node = e.target.closest?.('.node');
    if (node && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); node.dispatchEvent(new MouseEvent('click', { bubbles: true })); setTimeout(() => D.nodes[node.dataset.id]?.el.focus(), 0); return; }
    const stp = e.target.closest?.('[data-step]');
    if (stp && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); stop(); stepTo(+stp.dataset.step); return; }
    if (S.mode === 'trace' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !e.target.closest('.seg')) {
      e.preventDefault(); stop(); stepTo(S.step + (e.key === 'ArrowRight' ? 1 : -1));
    }
    if (e.key === 'Escape' && S.sel) { S.sel = null; applyState(); }
  });

  // flows animate only while the lab is on screen
  whileVisible(root, () => root.classList.toggle('animate', !prefersReduced()), () => { root.classList.remove('animate'); stop(); });
  let lastO = orient();
  mqV.addEventListener('change', () => { if (orient() !== lastO) { lastO = orient(); rebuild(); } });

  bus.on('lab:show', (id, mode = 'trace') => {
    setSystem(id);
    setMode(mode);
    root.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' });
    if (mode === 'trace') setTimeout(() => { if (!S.playing) play(); }, 700);
  });

  rebuild();
}
