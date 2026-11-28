import { $$, $ } from './util.js';

/* Content is visible without JS. With JS, elements rise in once as they enter. */
export function initReveal() {
  $$('.s-head h2').forEach(h2 => {
    $$('.rv-line > span', h2).forEach((s, i) => s.style.setProperty('--i', i));
    h2.classList.add('rv-group');
  });
  // stagger siblings in lists
  $$('.record, .principles, .facts').forEach(list => $$('.rv', list).forEach((el, i) => el.style.setProperty('--i', i % 6)));

  // statement: wrap words so each can take ink as it scrolls through view
  const st = $('#statement');
  if (st) {
    const wrap = node => {
      for (const n of [...node.childNodes]) {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) frag.append(part);
            else { const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.append(s); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) wrap(n);
      }
    };
    wrap(st);
  }

  const targets = $$('.rv, .rv-group');
  const io = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  targets.forEach(t => io.observe(t));
}
