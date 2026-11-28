/* Heavy experiences load only when needed: when they approach the viewport,
   or the moment a command (palette, terminal, link) asks for them. */
const loaded = {};
const loaders = {
  bench: () => import('../bench/bench.js').then(m => m.init()),
  lab: () => import('../lab/lab.js').then(m => m.init()),
  signal: () => import('../signal/signal.js').then(m => m.init()),
  dossier: () => import('../work/dossier.js').then(m => m.init())
};
export function load(key) {
  if (!loaders[key]) return Promise.resolve();
  return (loaded[key] ||= loaders[key]().catch(err => {
    delete loaded[key];
    console.warn('[lazy] failed to load', key, err);
    throw err;
  }));
}
export const ensure = name => load(name.split(':')[0]);
