import { $, $$, bus } from './util.js';

/* Context-aware navigation: the crumb shows where you are (fathiu.com/lab),
   the active section is marked, and a 1px line tracks reading progress. */
export function initNav() {
  const nav = $('#nav'), crumb = $('#crumb'), progress = $('#progress');
  const links = $$('.nav__links a');
  const sections = $$('main [data-path]');
  let current = 'index';

  const setPath = path => {
    if (path === current) return;
    current = path;
    crumb.textContent = path;
    crumb.classList.remove('swap'); void crumb.offsetWidth; crumb.classList.add('swap');
    links.forEach(a => a.setAttribute('aria-current', a.hash === '#' + path ? 'true' : 'false'));
  };

  // A section is "current" once its top passes 40% of the viewport.
  const io = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) setPath(e.target.dataset.path);
  }, { rootMargin: '-40% 0px -59% 0px' });
  sections.forEach(s => io.observe(s));

  let ticking = false;
  const onScroll = () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
      progress.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);
      nav.classList.toggle('is-scrolled', y > 8);
      ticking = false;
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* mobile sheet */
  const sheet = $('#sheet'), menuBtn = $('#menuBtn'), closeBtn = $('#sheetClose');
  let lastFocus = null;
  const open = () => {
    lastFocus = document.activeElement;
    sheet.classList.add('open'); menuBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    setTimeout(() => closeBtn.focus(), 50);
  };
  const close = (restore = true) => {
    sheet.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (restore) lastFocus?.focus();
  };
  menuBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', () => close());
  sheet.addEventListener('click', e => { if (e.target.closest('a,[data-open-palette]')) close(false); });
  sheet.addEventListener('keydown', e => {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') { // keep focus inside the sheet
      const f = $$('a,button', sheet), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  bus.on('goto', id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', '#' + id);
  });
  bus.on('nav:current', () => current);
}
