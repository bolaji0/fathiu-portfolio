import { $, $$, whileVisible } from './util.js';

/* Real numbers about this page, read from the browser — never hard-coded. */
export function snapshot() {
  const nav = performance.getEntriesByType('navigation')[0];
  const res = performance.getEntriesByType('resource');
  const bytes = res.reduce((a, r) => a + (r.transferSize || 0), nav?.transferSize || 0);
  const decoded = res.reduce((a, r) => a + (r.decodedBodySize || 0), nav?.decodedBodySize || 0);
  return {
    dcl: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
    load: nav && nav.loadEventEnd ? Math.round(nav.loadEventEnd) : null,
    bytes, decoded,
    req: res.length + 1,
    nodes: document.getElementsByTagName('*').length,
    js: res.filter(r => /\.js(\?|$)/.test(r.name)).length,
    lcp: lcpValue,
    cls: Math.round(clsValue * 1000) / 1000
  };
}

let lcpValue = null, clsValue = 0;
try {
  new PerformanceObserver(l => { const e = l.getEntries(); lcpValue = Math.round(e[e.length - 1].startTime); }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) clsValue += e.value; }).observe({ type: 'layout-shift', buffered: true });
} catch { /* older browsers: fields stay empty */ }

export const kb = b => (b < 1024 ? b + ' B' : (b / 1024).toFixed(1) + ' KB');

export function measureFps(ms = 1000) {
  return new Promise(res => {
    let n = 0; const t0 = performance.now();
    const f = t => { n++; if (t - t0 < ms) requestAnimationFrame(f); else res(Math.round((n * 1000) / (t - t0))); };
    requestAnimationFrame(f);
  });
}

export function initRuntime() {
  const root = $('#runtime');
  if (!root) return;
  const set = (k, v) => { const el = $(`[data-rt="${k}"]`, root); if (el) el.textContent = v; };
  const render = () => {
    const s = snapshot();
    set('dcl', s.dcl != null ? s.dcl + ' ms' : '—');
    set('load', s.load != null ? s.load + ' ms' : '—');
    set('bytes', s.bytes ? kb(s.bytes) : (s.decoded ? 'cached' : '—'));
    set('req', s.req);
    set('nodes', s.nodes.toLocaleString());
  };
  addEventListener('load', () => setTimeout(render, 0));
  let fpsTimer = null;
  whileVisible(root, () => {
    render();
    const loop = async () => { set('fps', (await measureFps(900)) + ' fps'); fpsTimer = setTimeout(loop, 1500); };
    loop();
  }, () => clearTimeout(fpsTimer));
  $('#year').textContent = new Date().getFullYear();
}
