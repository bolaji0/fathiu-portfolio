/* =====================================================================
   Project dossiers — each project opens as a document of its own:
   problem → objective → decisions → build → architecture → outcome.
   Deep-linkable at #work/<id>. Arrow keys move between projects.
   ===================================================================== */
import { $, $$, h, esc, bus } from '../core/util.js';
import { PROJECTS } from '../data/projects.js';
import { SYSTEMS } from '../data/architectures.js';
import { draw } from '../lab/lab.js';

const MOBILE_SHOT = { syntap: 'syntap-m', goodstore: 'goodstore-m' };
const liveLinks = p => p.links.filter(l => l.href);
const SHOT_URL = { syntap: 'syntap.tech', goodstore: 'goodstore.com.ng' };
const arrow = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true" style="width:11px;height:11px"><path d="M3 9 9 3M4 3h5v5"/></svg>';

export function init() {
  const dlg = $('#dossier');
  let current = -1, opener = null, tocIO = null;

  function render(i) {
    const p = PROJECTS[i];
    current = i;
    const prev = PROJECTS[(i - 1 + PROJECTS.length) % PROJECTS.length], next = PROJECTS[(i + 1) % PROJECTS.length];
    const chapters = [['problem', 'Problem'], ['objective', 'Objective'], ['decisions', 'Decisions'], ['built', 'What got built'], ['architecture', 'Architecture'], ['outcome', 'Outcome']];

    const visual = p.image ? shot(p) : p.lab ? mapFigure(p) : null;
    dlg.innerHTML = '';
    const close = h('button', { class: 'icon-btn', type: 'button', 'data-x': '', 'aria-label': 'Close dossier (Escape)' }, h('span', { html: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="m3 3 10 10M13 3 3 13"/></svg>' }), h('span', {}, 'esc'));
    dlg.append(h('div', { class: 'dos' },
      h('div', { class: 'dos__bar' }, h('div', { class: 'wrap', style: 'display:flex;align-items:center;gap:12px;height:100%' },
        h('span', { class: 'crumb', html: `<span class="crumb__host">fathiu.com/</span><span class="crumb__path">work/${esc(p.id)}</span>` }),
        h('button', { class: 'icon-btn', type: 'button', 'data-nav': -1, 'aria-label': `Previous project: ${prev.name}` }, '←'),
        h('button', { class: 'icon-btn', type: 'button', 'data-nav': 1, 'aria-label': `Next project: ${next.name}` }, '→'),
        close)),
      h('div', { class: 'wrap dos__grid' },
        h('aside', { class: 'dos__side' },
          h('div', {},
            h('p', { class: 'dos__num' }, `${String(i + 1).padStart(2, '0')} / ${String(PROJECTS.length).padStart(2, '0')} · ${p.year}`),
            h('h2', { class: 'dos__name', id: 'dosName' }, p.name),
            h('p', { class: 'dos__kind' }, p.kind)),
          h('p', { class: 'dos__st' }, h('span', { class: 'status-dot' + (p.statusKey === 'progress' ? ' status-dot--progress' : '') }), p.status),
          liveLinks(p).length ? h('div', { class: 'dos__links' }, liveLinks(p).map(l => h('a', { class: 'btn', href: l.href, target: '_blank', rel: 'noopener', html: `${esc(l.label)} ${arrow}` }))) : p.id === 'repeat' ? h('p', { class: 'label' }, 'Private repository — walkthrough on request') : null,
          h('nav', { class: 'dos__toc', 'aria-label': 'Chapters' }, chapters.map(([id, l], k) => h('a', { href: '#d-' + id, 'data-toc': id }, h('span', {}, String(k + 1).padStart(2, '0')), l)))
        ),
        h('article', { class: 'dos__main' },
          h('p', { class: 'dos__lead' }, p.oneLiner),
          visual,
          chap('problem', 'Problem', h('p', {}, p.problem)),
          chap('objective', 'Objective', h('p', {}, p.objective)),
          chap('decisions', 'Decisions', h('ol', { class: 'decisions' }, p.decisions.map((d, k) => h('li', {}, h('span', {}, String(k + 1).padStart(2, '0')), h('div', {}, h('b', {}, d.t), h('p', {}, d.d)))))),
          chap('built', 'What got built', h('ul', { class: 'built-list' }, p.build.map(b => h('li', {}, b))), h('div', { class: 'stack-row', style: 'margin-top:18px' }, p.stack.map(t => h('span', { class: 'chip' }, t)))),
          chap('architecture', 'Architecture',
            p.lab ? h('p', {}, SYSTEMS[p.lab].summary) : h('p', {}, 'A single client-side application — the interesting structure is in the code, not the topology.'),
            h('div', { class: 'dos__actions' },
              p.lab ? h('button', { class: 'btn btn--solid', type: 'button', 'data-lab-go': p.lab }, 'Trace it in the Architecture Lab →') : null,
              p.bench ? h('button', { class: 'btn', type: 'button', 'data-bench-go': p.bench }, 'Read the code in the Bench →') : null)),
          chap('outcome', 'Outcome', h('p', {}, p.outcome)),
          h('nav', { class: 'dos__next', 'aria-label': 'More projects' },
            h('button', { type: 'button', 'data-nav': -1 }, h('span', { class: 'label' }, '← Previous'), h('b', {}, prev.name)),
            h('button', { type: 'button', 'data-nav': 1 }, h('span', { class: 'label' }, 'Next →'), h('b', {}, next.name)))
        )
      )
    ));
    dlg.scrollTop = 0;
    // draw any architecture figure now that it's in the DOM
    $$('svg[data-map]', dlg).forEach(svg => draw(svg, SYSTEMS[svg.dataset.map], matchMedia('(max-width: 700px)').matches ? 'v' : 'h'));
    // chapter tracking
    tocIO?.disconnect();
    tocIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) $$('[data-toc]', dlg).forEach(a => a.classList.toggle('on', a.dataset.toc === e.target.id.slice(2))); }), { root: dlg, rootMargin: '-30% 0px -60% 0px' });
    $$('.chap', dlg).forEach(c => tocIO.observe(c));
    history.replaceState(null, '', '#work-' + p.id);
    document.title = `${p.name} — Mustapha Fathiu`;
  }

  const chap = (id, title, ...kids) => h('section', { class: 'chap', id: 'd-' + id, 'aria-labelledby': 'dh-' + id }, h('h3', { class: 'label', id: 'dh-' + id }, title), h('div', {}, kids));

  function shot(p) {
    const base = p.image.base, m = MOBILE_SHOT[p.id];
    const img = h('img', { src: `img/${base}-1200.webp`, srcset: `img/${base}-640.webp 640w, /img/${base}-1200.webp 1200w`, sizes: '(max-width: 960px) 100vw, 900px', alt: p.image.alt, width: 1200, height: 750, loading: 'lazy', decoding: 'async' });
    const bar = h('div', { class: 'shot__bar' }, h('div', { class: 'b-lights', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), h('span', { class: 'u' }, SHOT_URL[p.id] || ''));
    if (m) {
      const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Viewport' },
        h('button', { type: 'button', 'aria-pressed': 'true', 'data-vp': 'd' }, 'Desktop'),
        h('button', { type: 'button', 'aria-pressed': 'false', 'data-vp': 'm' }, 'Phone'));
      seg.style.cssText = 'padding:2px'; [...seg.children].forEach(b => { b.style.height = '24px'; });
      bar.append(seg);
      seg.addEventListener('click', e => {
        const b = e.target.closest('[data-vp]'); if (!b) return;
        [...seg.children].forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        if (b.dataset.vp === 'm') { img.removeAttribute('srcset'); img.src = `img/${m}.webp`; img.style.cssText = 'aspect-ratio:auto;width:min(390px,100%);margin:24px auto;border:1px solid var(--line-2);border-radius:18px;object-fit:contain'; img.alt = p.image.alt + ' (phone)'; }
        else { img.src = `img/${base}-1200.webp`; img.srcset = `img/${base}-640.webp 640w, /img/${base}-1200.webp 1200w`; img.style.cssText = ''; img.alt = p.image.alt; }
      });
    }
    return h('figure', { class: 'shot' }, bar, img, h('figcaption', {}, 'Rendered from the public repository, November 2026. Empty image slots are the site’s own placeholders for product photography.'));
  }

  function mapFigure(p) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'lab__svg'); svg.dataset.map = p.lab; svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', `${p.name} architecture`);
    return h('figure', { class: 'shot shot--map' }, h('div', { class: 'shot__bar' }, h('span', { class: 'u' }, `${p.name} · system map`)), svg,
      h('figcaption', {}, p.id === 'repeat' ? 'Private codebase — the structure is shown instead of screenshots.' : 'System map. Dashed parts are in development or planned.'));
  }

  function open(id, { fromHash = false } = {}) {
    const i = PROJECTS.findIndex(p => p.id === id);
    if (i < 0) return;
    if (!dlg.open) { opener = fromHash ? null : document.activeElement; render(i); dlg.showModal(); document.documentElement.style.overflow = 'hidden'; }
    else render(i);
    $('[data-x]', dlg)?.focus();
  }
  function close() {
    if (!dlg.open) return;
    dlg.close();
  }
  dlg.addEventListener('close', () => {
    document.documentElement.style.overflow = '';
    tocIO?.disconnect();
    history.replaceState(null, '', '#work');
    document.title = 'Mustapha Fathiu — Software Engineer';
    if (opener && document.contains(opener)) opener.focus(); else $('#work')?.scrollIntoView();
  });
  dlg.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('[data-x]')) return close();
    const nav = t.closest('[data-nav]'); if (nav) return render((current + +nav.dataset.nav + PROJECTS.length) % PROJECTS.length), $('[data-x]', dlg)?.focus();
    const lab = t.closest('[data-lab-go]'); if (lab) { close(); return bus.call('lab:show', lab.dataset.labGo, 'trace'); }
    const b = t.closest('[data-bench-go]'); if (b) { close(); return bus.call('bench:open', b.dataset.benchGo); }
    const toc = t.closest('[data-toc]'); if (toc) { e.preventDefault(); $('#d-' + toc.dataset.toc, dlg)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });
  dlg.addEventListener('keydown', e => {
    if (e.target.closest('input,textarea,.seg')) return;
    if (e.key === 'ArrowRight' && !e.altKey) { e.preventDefault(); render((current + 1) % PROJECTS.length); $('[data-x]', dlg)?.focus(); }
    if (e.key === 'ArrowLeft' && !e.altKey) { e.preventDefault(); render((current - 1 + PROJECTS.length) % PROJECTS.length); $('[data-x]', dlg)?.focus(); }
  });

  bus.on('dossier:open', open);
}
