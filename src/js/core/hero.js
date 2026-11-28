import { $, $$, isTouch, prefersReduced } from './util.js';

/* The hero has two layers. The visible one, and a blueprint generated from it:
   the same DOM, cloned, drawn as outlines with each element's real tag and
   measured size. A lens (pointer) or a wipe (touch / button) reveals it. */
export function initHero() {
  const hero = $('#index'), layer = $('#heroLayer'), bp = $('#bp');
  const ring = $('#lensRing'), xy = $('#bpXY'), btn = $('#inspectBtn'), hint = $('#lensHint');

  // entrance: wait briefly for the display font so letters don't reflow mid-animation
  const go = () => requestAnimationFrame(() => hero.classList.add('ready'));
  if (prefersReduced()) hero.classList.add('ready');
  else Promise.race([document.fonts?.ready, new Promise(r => setTimeout(r, 450))]).then(go);

  // live clock, Lagos time
  const clock = $('#clock');
  const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Lagos' });
  const tick = () => { clock.textContent = fmt.format(new Date()); };
  tick(); setInterval(tick, 15000);

  if (isTouch()) hint.textContent = 'Tap to see this page’s blueprint';

  /* -------- build the blueprint clone (lazily, on first interaction) -------- */
  let built = false;
  const build = () => {
    const clone = layer.cloneNode(true);
    clone.removeAttribute('id');
    clone.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
    bp.replaceChildren(clone);
    bp.setAttribute('inert', '');
    bp.append(sourcePanel());
    measure();
    built = true;
  };
  const measure = () => {
    const src = $$('[data-bp]', layer), dst = $$('[data-bp]', bp);
    src.forEach((el, i) => {
      const r = el.getBoundingClientRect();
      dst[i]?.setAttribute('data-dim', `${Math.round(r.width)}×${Math.round(r.height)}`);
    });
    const panel = bp.querySelector('.bp-src');
    if (panel) panel.replaceWith(sourcePanel());
  };
  const sourcePanel = () => {
    const h1 = $('.hero__name', layer), cs = getComputedStyle(h1);
    const pre = document.createElement('div');
    pre.className = 'bp-src';
    pre.innerHTML =
`<span class="c">&lt;!-- what you are looking at --&gt;</span>
&lt;h1 class="hero__name"&gt;
  &lt;span class="n1"&gt;MUSTAPHA&lt;/span&gt;
  &lt;span class="n2"&gt;
    &lt;span class="role"&gt;Software Engineer&lt;/span&gt;
    FATHIU
  &lt;/span&gt;
&lt;/h1&gt;

<span class="c">/* computed, at your viewport */</span>
font-size:    ${Math.round(parseFloat(cs.fontSize))}px
font-stretch: ${cs.fontStretch}  <span class="c">/* wdth axis */</span>
viewport:     ${innerWidth}×${innerHeight}
grid:         12 cols · ${getComputedStyle(document.documentElement).getPropertyValue('--pad').trim()} pad`;
    return pre;
  };
  let rt; addEventListener('resize', () => { if (!built) return; clearTimeout(rt); rt = setTimeout(measure, 200); });

  /* -------- lens (fine pointers only) -------- */
  let raf = 0, px = 0, py = 0, active = false, full = false;
  const R = 120;
  const paint = () => {
    raf = 0;
    const hr = hero.getBoundingClientRect();
    const x = px - hr.left, y = py - hr.top;
    const overUI = document.elementFromPoint(px, py)?.closest('a,button');
    const r = overUI ? 0 : R;
    for (const el of [bp, ring]) { el.style.setProperty('--x', x + 'px'); el.style.setProperty('--y', y + 'px'); el.style.setProperty('--r', r + 'px'); }
    hero.classList.toggle('lensing', r > 0);
    xy.style.setProperty('--lx', x + 16 + 'px'); xy.style.setProperty('--ly', y + 16 + 'px');
    const pad = parseFloat(getComputedStyle(layer).paddingLeft);
    const col = Math.min(12, Math.max(1, Math.ceil(((x - pad) / (layer.clientWidth - pad * 2)) * 12)));
    xy.textContent = `x ${Math.round(x)} · y ${Math.round(y)} · col ${col}`;
  };
  if (!isTouch()) {
    hero.addEventListener('pointerenter', () => { if (!built) build(); if (!full) { active = true; bp.classList.add('lens'); } });
    hero.addEventListener('pointermove', e => {
      if (!active || full) return;
      px = e.clientX; py = e.clientY;
      if (!raf) raf = requestAnimationFrame(paint);
    }, { passive: true });
    hero.addEventListener('pointerleave', () => {
      active = false; hero.classList.remove('lensing');
      bp.style.setProperty('--r', '0px'); ring.style.setProperty('--r', '0px');
    });
  }

  /* -------- full reveal (button, any device) -------- */
  btn.addEventListener('click', () => {
    if (!built) build();
    full = !full;
    btn.setAttribute('aria-pressed', String(full));
    const br = btn.getBoundingClientRect(), hr = hero.getBoundingClientRect();
    bp.style.setProperty('--x', br.left - hr.left + br.width / 2 + 'px');
    bp.style.setProperty('--y', br.top - hr.top + br.height / 2 + 'px');
    hero.classList.remove('lensing');
    if (full) { bp.classList.remove('lens', 'closing'); void bp.offsetWidth; bp.classList.add('full'); }
    else { bp.classList.remove('full'); bp.classList.add('closing'); bp.style.setProperty('--r', '0px'); setTimeout(() => { bp.classList.remove('closing'); if (active) bp.classList.add('lens'); }, 620); }
  });
}
