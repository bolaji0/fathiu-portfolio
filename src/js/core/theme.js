import { $, store, bus, prefersReduced, toast } from './util.js';

/* Theme switch with a circular reveal from the button (View Transitions API),
   falling back to an instant switch. Choice persists. */
export function initTheme() {
  const root = document.documentElement, btn = $('#themeBtn');
  const label = () => btn.setAttribute('aria-label', `Switch to ${root.dataset.theme === 'dark' ? 'light' : 'dark'} theme`);
  const meta = document.querySelectorAll('meta[name="theme-color"]');
  const apply = t => {
    root.dataset.theme = t; store.set('theme', t); label();
    meta.forEach(m => m.setAttribute('content', t === 'dark' ? '#0b0c0e' : '#eeece6'));
  };
  label();

  const toggle = (origin) => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    if (!document.startViewTransition || prefersReduced()) return apply(next);
    const r = (origin || btn).getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = document.startViewTransition(() => apply(next));
    vt.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 620, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(() => {});
  };
  btn.addEventListener('click', () => toggle(btn));
  bus.on('theme:toggle', () => toggle());
  bus.on('theme:set', t => (t === 'light' || t === 'dark') && apply(t));

  /* site-level motion switch, independent of the OS setting */
  const mBtn = $('#motionBtn');
  const mLabel = () => { mBtn.textContent = `Reduce motion: ${root.classList.contains('reduce-motion') ? 'on' : 'off'}`; };
  const mToggle = () => {
    const on = root.classList.toggle('reduce-motion');
    store.set('motion', on ? 'reduce' : 'full'); mLabel();
    toast(on ? 'Motion reduced' : 'Motion restored');
  };
  mLabel();
  mBtn.addEventListener('click', mToggle);
  bus.on('motion:toggle', mToggle);
}
