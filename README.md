# fathiu.com

Portfolio of Mustapha Fathiu, software engineer. Hand-built: HTML, CSS and plain JavaScript modules, bundled with esbuild. No framework, no tracking, no cookies.

## Run it

```bash
npm install
npm run build          # → dist/
npx serve dist         # or: cd dist && python3 -m http.server 8080
```

`dist/` is a static site. Deploy it anywhere static files are served (GitHub Pages, Cloudflare Pages, Netlify). All asset paths are relative, so it also works from a sub-folder.

## Deploying (GitHub Pages)

`.github/workflows/deploy.yml` builds the site and publishes `dist/` on every push to `main`. One-time setup: in the repo, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**. `public/CNAME` keeps the custom domain fathiu.com.

## What's here

| Experience | Where | Notes |
|---|---|---|
| Hero + Inspect layer | `src/js/core/hero.js`, `src/css/hero.css` | The hero is cloned into a blueprint layer, with each element's real tag and measured size. Desktop shows it through a lens; on touch screens the Inspect button reveals it. |
| Work dossiers | `src/js/work/dossier.js` | Deep links: `/#work-syntap`. ← → move between projects. |
| The Bench | `src/js/bench/` | Workspaces, tabs, margin notes, quick open (Ctrl/⌘ P), terminal (`help`). The "This site" workspace reads `dist/assets/self.json`, which the build writes from this repo's own source. |
| Architecture Lab | `src/js/lab/` | Explore / Trace / Decisions. `layout.js` is DOM-free; the build uses it to pre-render the work index glyphs. |
| Engineering Signal | `src/js/signal/signal.js` | One trace per domain, one column per piece of work. |
| Contact form | `index.html` (#composer) | Posts to FormSubmit, which emails it to you and redirects back to `#thanks`. The address comes from `CONTACT.email` in `projects.js`. |
| Command palette | `src/js/core/palette.js` | Ctrl/⌘ K or `/`. Shares a command bus with the terminal. |
| Runtime panel | `src/js/core/runtime.js` | Real numbers from the Performance API. |

Bench, Lab, Signal and dossiers are separate chunks. They load when they come near the viewport, or when the palette, a link or the terminal asks for them.

## Adding your links

Open `src/js/data/projects.js`. Every project has a `links` list such as `{ label: 'Live site', href: '' }`. Paste the URL into `href` and run `npm run build`. Empty links are hidden, so nothing on the page is broken while you're filling them in. The client websites (DAMIS, ISOBAT) are in `INDEX` in the same file and become links once their `href` is set.

To add a screenshot to a project, put `<name>-640.webp` and `<name>-1200.webp` in `public/img/`, then set `image: { base: '<name>', alt: '…' }` on the project. Without a screenshot, the dossier shows the project's system map.

## Editing content

All project facts live in **`src/js/data/`**:

- `projects.js`: projects, decisions, status, links, contact details
- `architectures.js`: Lab diagrams (nodes, edges, traces, decisions)
- `signal.js`: domains and the evidence for each one
- `src/js/bench/files.js`: Bench files and their margin notes

Rules the content follows: nothing invented. Statuses say what is live and what is planned, and the Bench labels each file as `excerpt` (copied from a public repo), `sketch` (reconstructed; the source is private), `doc` or `source`.

**Left out on purpose, add when ready:** start and end dates for the Walure Capital and Nupat Technologies roles (`index.html` → `#record`, and `profile/record.json` in `files.js`).

## Screenshots

`public/img/` holds screenshots rendered from the public repositories (Syntap, GoodStore), as WebP at 640/1200 px. To refresh one, render the page at 1440×900 and convert it with the same names.

## Quality bar (measured, Nov 2026, local static server)

- Lighthouse mobile: Performance 96–100 across runs (latest 100) · Accessibility 100 · Best Practices 100 · SEO 100
- Lighthouse desktop: 100 · 100 · 100 · 100
- 83 scripted interaction checks (Playwright) at 320–1920 px. No console errors, no horizontal overflow.
- Works with `prefers-reduced-motion`, with the site's own "Reduce motion" switch, and without JavaScript (content stays readable).
