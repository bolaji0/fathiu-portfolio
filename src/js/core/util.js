/* Small shared helpers. No dependencies. */

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
export const modKey = isMac ? '⌘' : 'Ctrl';

export const prefersReduced = () =>
  document.documentElement.classList.contains('reduce-motion') ||
  matchMedia('(prefers-reduced-motion: reduce)').matches;

export const isTouch = () => matchMedia('(hover: none), (pointer: coarse)').matches;

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
  return el;
}

export const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode: ignore */ } }
};

let toastTimer;
export function toast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

export async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('Copied: ' + text); return true; }
  catch {
    const ta = h('textarea', { style: 'position:fixed;opacity:0' }); ta.value = text; document.body.append(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch { /* noop */ }
    ta.remove(); toast(ok ? 'Copied: ' + text : 'Copy failed — select it manually'); return ok;
  }
}

/* Fuzzy score: subsequence match with bonuses for word starts and adjacency. */
export function fuzzy(q, text) {
  if (!q) return { score: 1, idx: [] };
  const t = text.toLowerCase(), s = q.toLowerCase();
  let ti = 0, score = 0, prev = -2; const idx = [];
  for (const ch of s) {
    const found = t.indexOf(ch, ti);
    if (found < 0) return null;
    score += found === prev + 1 ? 6 : 1;
    if (found === 0 || /[\s/._-]/.test(t[found - 1])) score += 4;
    idx.push(found); prev = found; ti = found + 1;
  }
  return { score: score - t.length * 0.02, idx };
}

export function markIdx(text, idx) {
  if (!idx.length) return esc(text);
  let out = ''; const set = new Set(idx);
  for (let i = 0; i < text.length; i++) out += set.has(i) ? `<mark>${esc(text[i])}</mark>` : esc(text[i]);
  return out;
}

/* Visible-only work: run cb while el intersects, stop when it leaves. */
export function whileVisible(el, onEnter, onLeave, rootMargin = '0px') {
  const io = new IntersectionObserver(([e]) => (e.isIntersecting ? onEnter() : onLeave()), { rootMargin });
  io.observe(el);
  return () => io.disconnect();
}

/* App-wide command bus: features register handlers, palette/terminal call them. */
const handlers = {};
export const bus = {
  on(name, fn) { handlers[name] = fn; },
  async call(name, ...args) {
    if (!handlers[name]) await import('./lazy.js').then(m => m.ensure(name));
    return handlers[name]?.(...args);
  },
  has: name => !!handlers[name]
};
