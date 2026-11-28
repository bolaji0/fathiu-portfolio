/* =====================================================================
   Single source of truth for project content.
   Used by: Work dossiers, the Bench (files + terminal), the Architecture
   Lab and Engineering Signal. Edit here; everything else follows.

   Rules this file follows:
   - Only facts evidenced by public repos, live sites or Mustapha's own
     project notes. No invented metrics, clients or outcomes.
   - `status` says honestly what is live, in progress or planned.
   - Screenshots were rendered from the public repositories (Nov 2026).
   - LINKS: every { label, href } with an empty href is hidden on the site.
     Fill in the href and it appears — nothing else to change.
   ===================================================================== */

export const PROJECTS = [
  {
    id: 'syntap',
    code: 'SYN',
    name: 'Syntap',
    kind: 'Physical-to-digital routing platform',
    year: '2026',
    status: 'Live — routing backend + admin built; Business dashboard rolling out',
    statusKey: 'live',
    oneLiner: 'An NFC stand that turns one tap into a Google review — and a routing layer that lets the same object point somewhere new later.',
    stack: ['Cloudflare Workers', 'D1', 'Vanilla JS', 'NFC', 'QR'],
    links: [
      { label: 'syntap.tech', href: 'https://syntap.tech' },
      { label: 'Site source', href: 'https://github.com/bolaji0/syntap' }
    ],
    image: { base: 'syntap', alt: 'Syntap homepage: “The physical world, connected.” with an empty product photography slot.' },
    problem: 'Local businesses in Nigeria earn few Google reviews: asking is awkward and the review link is buried. A link printed on a stand also dies the day the business changes it.',
    objective: 'One counter stand. Tap with NFC or scan the QR fallback, land on the business’s review page. Change where it points later without reprinting anything.',
    decisions: [
      { t: 'Indirection over hard-coding', d: 'The tag encodes a Syntap route, not the Google link. The destination lives server-side, keyed by a per-device identity, so it can change without touching the hardware.' },
      { t: 'Edge routing on Workers + D1', d: 'Redirects run on Cloudflare’s edge with D1 for devices and destinations — no server to keep alive, free-tier friendly.' },
      { t: 'Respect the runtime’s limits', d: 'Workers’ crypto.subtle rejects PBKDF2 above 100,000 iterations. Admin login crashed at 210,000; the fix caps the cost and makes verification fail closed instead of throwing.' },
      { t: 'An honest interface', d: 'Dashboard figures on the marketing site are labelled illustrative until Syntap Business is live. No guaranteed rankings, no “a tap equals a review”.' }
    ],
    build: [
      'NFC tap and QR scan resolve through the same route',
      'Admin portal with server-side auth and password hashing',
      'Brand homepage split from a dedicated product page with config-driven packages',
      'WhatsApp ordering with a configurable business number'
    ],
    outcome: 'Live at syntap.tech. The first product, Syntap Review, is on sale; the routing engine is product-agnostic so menus, cards and payments can ride on it later.',
    bench: 'projects/syntap/route.js',
    lab: 'syntap',
    signal: { backend: 2, frontend: 1, api: 1, data: 2, arch: 2, infra: 2, security: 2 }
  },
  {
    id: 'nuvela',
    code: 'NUV',
    name: 'Nuvela',
    kind: 'Multi-currency fintech wallet',
    year: '2026',
    status: 'In progress — demo money only, no real funds',
    statusKey: 'progress',
    oneLiner: 'A multi-currency wallet built from zero to show the whole shape of a fintech product — accounts, balances and identity — with demo money only.',
    stack: ['React', 'TypeScript'],
    links: [
      { label: 'Live demo', href: '' },
      { label: 'Repository', href: '' }
    ],
    image: null,
    problem: 'A fintech product is judged on trust before features: whose money is this, in which currency, and is this person who they say they are? A portfolio rarely shows any of that.',
    objective: 'Build a wallet end to end, from an empty repo, to show I can design the parts a fintech team actually worries about — and keep it unmistakably a demo.',
    decisions: [
      { t: 'Demo money, by design', d: 'No real funds move, and the product says so. A fintech demo that could be mistaken for a live service is a liability, not a portfolio piece.' },
      { t: 'Multi-currency at the core', d: 'Currency is the centre of the product rather than an add-on, because it touches every screen and every record.' },
      { t: 'Identity as a workflow', d: 'Planned verification: a live video check compared against the uploaded ID by a person, after which the account is marked verified in the database.' },
      { t: 'Near-zero running cost', d: 'Planned to run on free infrastructure, paying only for a domain.' }
    ],
    build: [
      'Wallet interface in React and TypeScript',
      'Multi-currency wallet experience',
      'Identity verification flow — designed, being built'
    ],
    outcome: 'In progress, built for a fintech application. Happy to walk through it live.',
    bench: 'projects/nuvela/README.md',
    lab: 'nuvela',
    signal: {}
  },
  {
    id: 'rockguy',
    code: 'RGT',
    name: 'The Rock Guy TX',
    kind: 'Client build — aggregate supplier, Texas',
    year: '2026',
    status: 'In progress — frontend first, backend after owner approval',
    statusKey: 'progress',
    oneLiner: 'A multi-page website for a Texas rock and aggregate supplier, scoped to what the business needs and built to a standard that sells the next client.',
    stack: ['Multi-page site', 'Content admin', 'GitHub', 'Netlify'],
    links: [
      { label: 'Live site', href: '' }
    ],
    image: null,
    problem: 'An aggregate supplier sells on trust and availability, and a website that looks like a template undersells a business moving tonnes of material.',
    objective: 'A site the owner can run himself: sophisticated but simple to use, with content he edits through a plain admin.',
    decisions: [
      { t: 'Scope is a design decision', d: 'No delivery tracking, no contractor portal. A multi-page site and an admin that does content CRUD well, rather than features the business would not use.' },
      { t: 'Approve the front, then build the back', d: 'The frontend ships first as a demo for the owner. APIs, database, admin and email follow once the experience is signed off, so no backend is built for a design that changes.' },
      { t: 'Start over when it is wrong', d: 'Earlier design directions were rejected outright and the frontend was restarted from scratch rather than patched.' },
      { t: 'Simple, cheap hosting', d: 'Code on GitHub, hosted on Netlify.' }
    ],
    build: [
      'Multi-page marketing site, rebuilt from a clean slate',
      'Content admin (simple CRUD) — backend phase',
      'Contact handling by email — backend phase',
      'GitHub → Netlify deployment'
    ],
    outcome: 'In progress. The frontend goes to the owner for review first; the backend follows approval.',
    bench: 'projects/rockguy/SCOPE.md',
    lab: 'rockguy',
    signal: {}
  },
  {
    id: 'goodstore',
    code: 'GST',
    name: 'GoodStore',
    kind: 'Commerce storefront + order backend',
    year: '2026',
    status: 'Live storefront; order/analytics backend in launch hardening',
    statusKey: 'progress',
    oneLiner: 'A pay-on-delivery storefront for Nigeria where every product page shares one tracker and one order API — and the server, not the browser, decides the price.',
    stack: ['Vanilla JS', 'Cloudflare Workers', 'D1', 'GitHub Pages'],
    links: [
      { label: 'goodstore.com.ng', href: 'https://goodstore.com.ng' },
      { label: 'Repository', href: 'https://github.com/bolaji0/goodstore' }
    ],
    image: { base: 'goodstore', alt: 'GoodStore homepage: “Anything you need, delivered to you.”' },
    problem: 'Each product launches as its own landing page. Without a shared backend there is no reliable order record — only WhatsApp threads — and no way to see where buyers drop off.',
    objective: 'A contract every product page follows: one shared tracker, funnel events by data attribute, and real orders created through an API with the backend’s totals as authoritative.',
    decisions: [
      { t: 'Server-authoritative pricing', d: 'The page shows prices, but the order response returns product price, delivery charge and amount due. The client never computes what a customer owes.' },
      { t: 'Track behaviour, never input', d: 'form_start and validation errors are recorded; what a customer types is never logged.' },
      { t: 'Declarative instrumentation', d: 'data-gs-view and data-gs-event attributes keep tracking out of page logic, so new product pages inherit it.' },
      { t: 'Ship with the risks written down', d: 'The launch note lists what is not done yet: order idempotency, rate limiting, anti-bot, a permissive CORS fallback.' }
    ],
    build: [
      'Storefront catalogue linking to independent product pages',
      'Order form → API → WhatsApp confirmation handoff (cash on delivery)',
      'Session/UTM attribution and section-view + video tracking',
      'Admin page against the Worker API'
    ],
    outcome: 'Storefront and product pages are live. The backend is being hardened against the risks listed in the launch notes before ads scale.',
    bench: 'projects/goodstore/LAUNCH_NOTES.md',
    lab: 'goodstore',
    signal: { backend: 2, frontend: 1, api: 2, data: 2, arch: 2, infra: 1, security: 1 }
  },
  {
    id: 'tablelight',
    code: 'TBL',
    name: 'Tablelight',
    kind: 'Multi-tenant restaurant menu platform',
    year: '2026',
    status: 'In development',
    statusKey: 'progress',
    oneLiner: 'One platform, many restaurants: QR menus for diners, a management dashboard for staff, and optional ordering through WhatsApp.',
    stack: ['Multi-tenant SaaS', 'QR', 'WhatsApp'],
    links: [
      { label: 'Live site', href: '' },
      { label: 'Repository', href: '' }
    ],
    image: null,
    problem: 'Printed menus go stale the day a price changes, and most restaurants cannot justify custom software.',
    objective: 'A product sold to many restaurants at once: each gets its own menu and dashboard on shared infrastructure.',
    decisions: [
      { t: 'Multi-tenant, not one site per client', d: 'Every restaurant is a tenant on one platform, so onboarding a new one is data, not a deployment.' },
      { t: 'QR as the front door', d: 'Diners need no app and no account: scan, and the restaurant’s current menu opens.' },
      { t: 'WhatsApp as an optional channel', d: 'Ordering goes through a channel restaurants already use, and is optional per restaurant.' }
    ],
    build: [
      'QR menus per restaurant',
      'Admin dashboard for menu management',
      'Optional WhatsApp ordering'
    ],
    outcome: 'In development and running locally.',
    bench: 'projects/tablelight/README.md',
    lab: 'tablelight',
    signal: {}
  },
  {
    id: 'repeat',
    code: 'RPT',
    name: 'REPEAT',
    kind: 'Quantitative market-research lab',
    year: '2026',
    status: 'In progress — private repository',
    statusKey: 'progress',
    oneLiner: 'A research system testing whether recurring candlestick patterns in EUR/USD, GBP/USD and USD/JPY carry information beyond base rates. Research only — no live trading.',
    stack: ['FastAPI', 'Polars', 'PostgreSQL', 'React', 'TypeScript', 'Oracle Cloud ARM64'],
    links: [],
    image: null,
    problem: 'Pattern claims in trading are rarely tested against the simplest baseline: how often would that outcome happen anyway?',
    objective: 'Measure patterns against base rates, reproducibly, on infrastructure that costs nothing.',
    decisions: [
      { t: 'Base rates first', d: 'Every pattern is compared with the unconditional frequency of the outcome before it is called a signal.' },
      { t: 'Columnar processing', d: 'Polars for the heavy data work; PostgreSQL for results; FastAPI serving a React/TypeScript dashboard.' },
      { t: 'Free resources only', d: 'No paid data feeds or paid cloud; moving to an Oracle Cloud Always Free ARM64 instance.' },
      { t: 'Change in controlled phases', d: 'Each upgrade phase ends with a report; no deployment without explicit sign-off.' }
    ],
    build: ['Data pipeline and pattern statistics', 'FastAPI service', 'React/TypeScript research dashboard', 'Phased migration to an always-on ARM64 host'],
    outcome: 'Ongoing. Code is private; happy to walk through it on a call.',
    bench: 'projects/repeat/README.md',
    lab: 'repeat',
    signal: { backend: 2, frontend: 1, api: 1, data: 2, arch: 2, infra: 2, security: 0 }
  }
];

/* Client websites, listed in the work index without full dossiers. */
export const INDEX = [
  { id: 'damis', name: 'DAMIS', kind: 'School website, Lagos', note: 'Website for Digital Age Model International School, Ifako-Ijaiye — built as a reusable foundation for future school sites.', stack: 'Client work', href: '' },
  { id: 'isobat', name: 'ISOBAT', kind: 'Institution website', note: 'Website for an Islamic educational institution.', stack: 'Client work', href: '' }
];

export const CONTACT = {
  email: 'bjmustapha48@gmail.com',
  github: 'https://github.com/bolaji0',
  linkedin: 'https://ng.linkedin.com/in/mustapha-fathiu-7a85a422b',
  site: 'https://fathiu.com'
};

export const byId = id => PROJECTS.find(p => p.id === id);
