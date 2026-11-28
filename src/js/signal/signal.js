/* =====================================================================
   Engineering Signal — technical range drawn as a multi-channel trace.
   One channel per domain, one column per piece of work. A peak means the
   domain shows up there (tall = core, short = present). No percentages.
   ===================================================================== */
import { $, $$, h, esc, bus } from '../core/util.js';
import { DOMAINS, SOURCES } from '../data/signal.js';
import { byId } from '../data/projects.js';

const NS = 'http://www.w3.org/2000/svg';
const s = (tag, a = {}) => { const el = document.createElementNS(NS, tag); for (const k in a) el.setAttribute(k, a[k]); return el; };

export function init() {
  const root = $('#signalRoot');
  let sel = 0;

  root.replaceChildren();
  const list = h('div', { class: 'sig-domains', role: 'tablist', 'aria-label': 'Domains', 'aria-orientation': 'vertical' },
    DOMAINS.map((d, i) => h('button', { type: 'button', role: 'tab', id: 'sig-tab-' + d.id, 'aria-controls': 'sigPanel', 'data-i': i, tabindex: i === 0 ? '0' : '-1' },
      h('span', { class: 'c' }, d.short), h('span', {}, d.label), h('span', { class: 'k' }, String(Object.keys(d.evidence).length)))));
  const scope = h('div', { class: 'sig-scope' });
  const svg = s('svg', { role: 'img', 'aria-label': 'Signal traces: each domain across each project' });
  const tip = h('div', { class: 'sig-tip', 'aria-hidden': 'true' });
  scope.append(svg, tip);
  const head = h('div', { class: 'sig-head' });
  const body = h('div', { class: 'sig-body' });
  const panel = h('div', { class: 'sig-main', id: 'sigPanel', role: 'tabpanel' }, scope, head, body);
  root.append(list, panel);
  const tabs = $$('[role="tab"]', list);

  let geo = null;
  function drawScope() {
    const W = Math.max(300, Math.round(scope.clientWidth - 16));
    const narrow = W < 560;
    const top = 30, band = narrow ? 30 : 38, left = narrow ? 30 : 44, right = 14;
    const H = top + DOMAINS.length * band + 8;
    const colW = (W - left - right) / SOURCES.length;
    const cx = i => left + colW * (i + 0.5);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.replaceChildren();
    SOURCES.forEach((src, i) => {
      svg.append(s('line', { class: 'sig-grid', x1: cx(i), y1: top - 6, x2: cx(i), y2: H - 4 }));
      const t = s('text', { class: 'sig-col-lbl', x: cx(i), y: 14, 'text-anchor': 'middle', 'data-col': i }); t.textContent = src.code; svg.append(t);
    });
    const sigma = colW * 0.2, amp = band * 0.62;
    DOMAINS.forEach((d, di) => {
      const y0 = top + band * (di + 1) - 6;
      const lab = s('text', { class: 'sig-col-lbl', x: 2, y: y0 - 2, 'data-d': di }); lab.textContent = d.short; svg.append(lab);
      let p = '', area = '';
      for (let x = left - 6; x <= W - right + 6; x += 2) {
        let v = 0;
        SOURCES.forEach((src, i) => { const e = d.evidence[src.id]; if (e) v += (e[0] === 2 ? 1 : 0.48) * Math.exp(-(((x - cx(i)) / sigma) ** 2)); });
        const ripple = 0.6 * Math.sin(x * 0.21 + di * 1.7) * Math.sin(x * 0.037 + di);
        const y = (y0 - v * amp + ripple).toFixed(1);
        p += (p ? 'L' : 'M') + x + ',' + y;
      }
      area = p + `L${W - right + 6},${y0}L${left - 6},${y0}Z`;
      svg.append(s('path', { class: 'sig-fill', d: area, 'data-d': di }));
      const tr = s('path', { class: 'sig-trace', d: p, 'data-d': di }); svg.append(tr);
      // invisible hit band for selecting a channel
      svg.append(s('rect', { x: left - 6, y: y0 - band + 6, width: W - left - right + 12, height: band, fill: 'transparent', 'data-band': di, style: 'cursor:pointer' }));
    });
    const cursor = s('line', { class: 'sig-cursor', y1: top - 6, y2: H - 4 }); svg.append(cursor);
    geo = { W, H, top, band, left, colW, cx, amp, cursor };
    markSelected(false);
  }

  function markSelected(animate = true) {
    $$('.sig-trace, .sig-fill', svg).forEach(p => p.classList.toggle('sel', +p.dataset.d === sel));
    $$('.sig-peak', svg).forEach(c => c.remove());
    const d = DOMAINS[sel], y0 = geo.top + geo.band * (sel + 1) - 6;
    SOURCES.forEach((src, i) => {
      const e = d.evidence[src.id]; if (!e) return;
      const c = s('circle', { class: 'sig-peak', cx: geo.cx(i), cy: y0 - (e[0] === 2 ? 1 : 0.48) * geo.amp, r: 4.5, tabindex: '0', role: 'button', 'data-col': i, 'aria-label': `${src.name}: ${e[1]}` });
      svg.append(c);
    });
    const tr = $(`.sig-trace[data-d="${sel}"]`, svg);
    if (animate && tr && !document.documentElement.classList.contains('reduce-motion') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const len = tr.getTotalLength();
      tr.animate([{ strokeDasharray: `${len}`, strokeDashoffset: len }, { strokeDasharray: `${len}`, strokeDashoffset: 0 }], { duration: 900, easing: 'cubic-bezier(.16,1,.3,1)' });
    }
  }

  function renderPanel() {
    const d = DOMAINS[sel];
    tabs.forEach((t, i) => { t.setAttribute('aria-selected', String(i === sel)); t.tabIndex = i === sel ? 0 : -1; });
    panel.setAttribute('aria-labelledby', 'sig-tab-' + d.id);
    head.replaceChildren(h('p', { class: 'label', style: 'margin-bottom:10px' }, `${d.short} · channel ${sel + 1} of ${DOMAINS.length}`), h('h3', {}, d.label), h('p', {}, d.line));
    const ev = SOURCES.filter(src => d.evidence[src.id]).sort((a, b) => d.evidence[b.id][0] - d.evidence[a.id][0]);
    body.replaceChildren(
      h('div', {},
        h('h4', { class: 'label' }, 'Concepts'), h('div', { class: 'sig-tags' }, d.concepts.map(c => h('span', { class: 'chip t' }, c))),
        h('h4', { class: 'label' }, 'Technology'), h('div', { class: 'sig-tags' }, d.tech.map(c => h('span', { class: 'chip' }, c)))),
      h('div', {},
        h('h4', { class: 'label' }, 'Evidence'),
        h('ul', { class: 'sig-ev' }, ev.map(src => {
          const [lv, text] = d.evidence[src.id], p = byId(src.id);
          return h('li', {},
            h('span', { class: 'src' }, h('i', { class: lv === 2 ? '' : 'lo', title: lv === 2 ? 'core' : 'present' }), src.name),
            h('p', {}, text, p ? h('button', { type: 'button', class: 'lnk', 'data-dossier': p.id }, 'dossier') : src.id === 'dotnet' ? h('button', { type: 'button', class: 'lnk', 'data-goto': 'record' }, 'record') : null));
        })))
    );
    [head, body].forEach(el => { el.classList.remove('sig-anim'); void el.offsetWidth; el.classList.add('sig-anim'); });
  }

  function select(i, focus = false) {
    sel = (i + DOMAINS.length) % DOMAINS.length;
    renderPanel(); markSelected();
    if (focus) tabs[sel].focus();
  }

  /* ---------------------------------------------------------- events */
  list.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) select(+b.dataset.i); });
  list.addEventListener('keydown', e => {
    const k = e.key;
    if (['ArrowDown', 'ArrowRight'].includes(k)) { e.preventDefault(); select(sel + 1, true); }
    if (['ArrowUp', 'ArrowLeft'].includes(k)) { e.preventDefault(); select(sel - 1, true); }
    if (k === 'Home') { e.preventDefault(); select(0, true); }
    if (k === 'End') { e.preventDefault(); select(DOMAINS.length - 1, true); }
  });
  const colAt = x => Math.max(0, Math.min(SOURCES.length - 1, Math.floor((x - geo.left) / geo.colW)));
  const showTip = (col, px, py) => {
    const src = SOURCES[col], e = DOMAINS[sel].evidence[src.id];
    $$('.sig-col-lbl[data-col]', svg).forEach(t => t.classList.toggle('hot', +t.dataset.col === col));
    geo.cursor.setAttribute('x1', geo.cx(col)); geo.cursor.setAttribute('x2', geo.cx(col)); geo.cursor.style.opacity = 1;
    tip.innerHTML = `<b>${esc(src.name)} · ${esc(DOMAINS[sel].label)}</b>${e ? esc(e[1]) : '<span class="muted">No evidence here — and none claimed.</span>'}`;
    const sr = scope.getBoundingClientRect();
    const x = Math.min(px + 14, sr.width - 270), y = Math.max(4, py - 70);
    tip.style.left = Math.max(4, x) + 'px'; tip.style.top = y + 'px'; tip.classList.add('show');
  };
  const hideTip = () => { tip.classList.remove('show'); if (geo) geo.cursor.style.opacity = 0; $$('.sig-col-lbl.hot', svg).forEach(t => t.classList.remove('hot')); };
  svg.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) * (geo.W / r.width);
    if (x < geo.left - 4) return hideTip();
    showTip(colAt(x), e.clientX - r.left, e.clientY - r.top + 8);
  });
  svg.addEventListener('pointerleave', hideTip);
  svg.addEventListener('click', e => {
    const band = e.target.closest('[data-band]'); const peak = e.target.closest('.sig-peak');
    if (peak) { const r = svg.getBoundingClientRect(), c = +peak.dataset.col; showTip(c, geo.cx(c) * (r.width / geo.W), +peak.getAttribute('cy') * (r.width / geo.W)); return; }
    if (band && +band.dataset.band !== sel) select(+band.dataset.band);
  });
  svg.addEventListener('focusin', e => { const p = e.target.closest('.sig-peak'); if (p) { const r = svg.getBoundingClientRect(), c = +p.dataset.col; showTip(c, geo.cx(c) * (r.width / geo.W), +p.getAttribute('cy') * (r.width / geo.W)); } });
  svg.addEventListener('focusout', hideTip);
  svg.addEventListener('keydown', e => {
    const p = e.target.closest('.sig-peak'); if (!p || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); const src = SOURCES[+p.dataset.col]; if (byId(src.id)) bus.call('dossier:open', src.id); else bus.call('goto', 'record');
  });
  body.addEventListener('click', e => { const g = e.target.closest('[data-goto]'); if (g) bus.call('goto', g.dataset.goto); });

  let rw = 0;
  new ResizeObserver(() => { const w = scope.clientWidth; if (Math.abs(w - rw) > 4) { rw = w; drawScope(); } }).observe(scope);
  bus.on('signal:select', id => { const i = DOMAINS.findIndex(d => d.id === id); if (i >= 0) select(i); bus.call('goto', 'signal'); });

  drawScope();
  renderPanel();
}
