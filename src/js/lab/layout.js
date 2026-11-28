/* Pure layout for architecture diagrams — no DOM, so the build can use it
   too (it pre-renders each project's glyph into the HTML).
   'h' = lanes as columns (wide screens); 'v' = lanes as stacked bands (phones). */

export function layout(sys, orient = 'h') {
  const N = sys.nodes.map(n => ({ ...n }));
  if (orient === 'h') {
    const W = 960, laneW = W / sys.lanes.length, bw = 160, bh = 58, top = 56, rowH = 100;
    const rows = Math.max(...N.map(n => n.row)) + 1;
    N.forEach(n => { n.w = bw; n.h = bh; n.cx = laneW * (n.lane + 0.5); n.cy = top + rowH * (n.row + 0.5); });
    const H = top + rows * rowH + 16;
    const lanes = sys.lanes.map((l, i) => ({ label: l, x: laneW * i, y: 0, w: laneW, h: H, lx: laneW * i + 14, ly: 26 }));
    return { W, H, nodes: N, lanes, orient };
  }
  // vertical bands, up to 2 nodes per line
  const W = 360, pad = 12, bw = 160, bh = 54, gapY = 16, label = 30;
  let y = 0; const lanes = [];
  sys.lanes.forEach((l, li) => {
    const inLane = N.filter(n => n.lane === li).sort((a, b) => a.row - b.row);
    const lines = Math.max(1, Math.ceil(inLane.length / 2));
    const bandH = label + lines * (bh + gapY) + 4;
    inLane.forEach((n, i) => {
      const line = Math.floor(i / 2), col = i % 2, inLine = Math.min(2, inLane.length - line * 2);
      n.w = bw; n.h = bh;
      n.cx = inLine === 1 ? W / 2 : pad + bw / 2 + col * (W - pad * 2 - bw);
      n.cy = y + label + line * (bh + gapY) + bh / 2;
    });
    lanes.push({ label: l, x: 0, y, w: W, h: bandH, lx: 2, ly: y + 18 });
    y += bandH;
  });
  return { W, H: y + 4, nodes: N, lanes, orient };
}

/* Edge path between two boxes; chooses horizontal or vertical anchoring. */
export function edgePath(a, b) {
  const dx = b.cx - a.cx, dy = b.cy - a.cy;
  let sx, sy, tx, ty, d;
  if (Math.abs(dx) > Math.abs(dy) * 1.2) {
    sx = a.cx + Math.sign(dx) * a.w / 2; sy = a.cy; tx = b.cx - Math.sign(dx) * b.w / 2; ty = b.cy;
    const mx = (sx + tx) / 2; d = `M${sx},${sy} C${mx},${sy} ${mx},${ty} ${tx},${ty}`;
  } else {
    sx = a.cx; sy = a.cy + Math.sign(dy || 1) * a.h / 2; tx = b.cx; ty = b.cy - Math.sign(dy || 1) * b.h / 2;
    const my = (sy + ty) / 2; d = `M${sx},${sy} C${sx},${my} ${tx},${my} ${tx},${ty}`;
  }
  return d;
}

/* Tiny glyph of a system for the work index (string SVG, 120×56). */
export function glyph(sys) {
  if (!sys) return cubeGlyph();
  const L = layout(sys, 'h');
  const sx = 112 / L.W, sy = 48 / (L.H - 40);
  const pos = n => [4 + n.cx * sx, 4 + (n.cy - 40) * sy];
  const byId = Object.fromEntries(L.nodes.map(n => [n.id, n]));
  let s = '';
  sys.edges.forEach(([f, t, , st]) => {
    const [x1, y1] = pos(byId[f]), [x2, y2] = pos(byId[t]); const mx = (x1 + x2) / 2;
    s += `<path d="M${x1.toFixed(1)},${y1.toFixed(1)} C${mx.toFixed(1)},${y1.toFixed(1)} ${mx.toFixed(1)},${y2.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}" fill="none" stroke="currentColor" stroke-width="1" ${st === 'planned' ? 'stroke-dasharray="2 2" opacity=".6"' : ''}/>`;
  });
  L.nodes.forEach(n => {
    const [x, y] = pos(n);
    const open = n.status !== 'built';
    s += `<rect x="${(x - 5).toFixed(1)}" y="${(y - 3.5).toFixed(1)}" width="10" height="7" rx="1.5" fill="${open ? 'var(--bg)' : 'currentColor'}" stroke="currentColor" stroke-width="1" ${n.status === 'planned' || n.status === 'dev' ? 'stroke-dasharray="1.5 1.5"' : ''}/>`;
  });
  return `<svg class="wr-glyph" viewBox="0 0 120 56" aria-hidden="true">${s}</svg>`;
}
function cubeGlyph() {
  let s = '';
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) s += `<rect x="${42 + c * 12}" y="${10 + r * 12}" width="10" height="10" rx="1.5" fill="${(r + c) % 2 ? 'none' : 'currentColor'}" stroke="currentColor" stroke-width="1"/>`;
  return `<svg class="wr-glyph" viewBox="0 0 120 56" aria-hidden="true">${s}<path d="M80 22h10m-4-4 4 4-4 4" fill="none" stroke="currentColor"/></svg>`;
}
