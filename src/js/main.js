/* Entry point. Core shell runs immediately; the heavy experiences
   (Bench, Lab, Signal, dossiers) load when they approach the viewport
   or when something asks for them. */
import { $, $$, bus, modKey } from './core/util.js';
import { load } from './core/lazy.js';
import { initNav } from './core/nav.js';
import { initTheme } from './core/theme.js';
import { initHero } from './core/hero.js';
import { initReveal } from './core/reveal.js';
import { initPalette } from './core/palette.js';
import { initRuntime } from './core/runtime.js';
import { initContact } from './core/contact.js';

$$('.mod-key').forEach(el => { el.textContent = modKey; });

initTheme();
initNav();
initHero();
initReveal();
initPalette();
initRuntime();
initContact();

/* lazy experiences: start loading ~1 screen before they are needed */
const lazy = [['#benchRoot', 'bench'], ['#labRoot', 'lab'], ['#signalRoot', 'signal'], ['#work', 'dossier']];
const io = new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting) { load(e.target.dataset.lazy); io.unobserve(e.target); }
}, { rootMargin: '900px 0px' });
lazy.forEach(([sel, key]) => { const el = $(sel); if (el) { el.dataset.lazy = key; io.observe(el); } });

/* declarative hooks used across the page */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-dossier],[data-bench-open],[data-lab]');
  if (!t) return;
  e.preventDefault();
  if (t.dataset.dossier) bus.call('dossier:open', t.dataset.dossier);
  else if (t.dataset.benchOpen) bus.call('bench:open', t.dataset.benchOpen);
  else if (t.dataset.lab) bus.call('lab:show', t.dataset.lab, 'trace');
});

/* deep links: #work-<project> opens that dossier (also accepts #work/<project>) */
const route = () => {
  const m = location.hash.match(/^#work[-/]([\w]+)$/);
  if (m) bus.call('dossier:open', m[1], { fromHash: true });
};
addEventListener('hashchange', route);
route();
