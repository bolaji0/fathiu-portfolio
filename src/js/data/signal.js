/* Engineering Signal: technical range expressed as evidence.
   Each domain lists concepts, technologies and the concrete place it shows up.
   Strength per source: 2 = core to that project, 1 = present. No percentages.
   Only what each project actually evidences — planned work is said to be planned. */

export const SOURCES = [
  { id: 'syntap', code: 'SYN', name: 'Syntap' },
  { id: 'nuvela', code: 'NUV', name: 'Nuvela' },
  { id: 'rockguy', code: 'RGT', name: 'The Rock Guy TX' },
  { id: 'goodstore', code: 'GST', name: 'GoodStore' },
  { id: 'tablelight', code: 'TBL', name: 'Tablelight' },
  { id: 'repeat', code: 'RPT', name: 'REPEAT' },
  { id: 'dotnet', code: 'NET', name: 'C# / .NET roles' }
];

export const DOMAINS = [
  {
    id: 'backend', label: 'Backend', short: 'BE',
    line: 'Where I started. Services that route, authenticate and own the truth.',
    concepts: ['Request routing & redirects', 'Server-side sessions', 'Authoritative business logic', 'Service boundaries'],
    tech: ['C#', '.NET', 'Cloudflare Workers', 'FastAPI', 'Node.js', 'Express'],
    evidence: {
      dotnet: [2, 'Backend development in C# and .NET at Walure Capital and Nupat Technologies.'],
      syntap: [2, 'Routing Worker resolving device identity → destination; admin API with server-side auth.'],
      goodstore: [2, 'Worker API creating sessions, events and orders with server-side totals.'],
      repeat: [2, 'FastAPI service in front of PostgreSQL.'],
      tablelight: [1, 'One platform serving many restaurants.'],
      rockguy: [1, 'Content and enquiry backend — the phase after frontend approval.']
    }
  },
  {
    id: 'frontend', label: 'Frontend', short: 'FE',
    line: 'Interfaces that hold state honestly and stay fast on a cheap phone.',
    concepts: ['Typed UI state', 'Multi-page sites', 'Accessible interaction', 'Motion with purpose', 'Performance budgets'],
    tech: ['React', 'TypeScript', 'JavaScript', 'Vite', 'Tailwind', 'GSAP'],
    evidence: {
      nuvela: [2, 'Multi-currency wallet interface in React and TypeScript.'],
      rockguy: [2, 'Client multi-page site, rebuilt from scratch until it met the brief.'],
      repeat: [1, 'React + TypeScript research dashboard.'],
      syntap: [1, 'Brand site and product page, config-driven, in vanilla JS.'],
      goodstore: [1, 'Product pages instrumented through data attributes.'],
      tablelight: [1, 'Diner menus and a staff dashboard.']
    }
  },
  {
    id: 'api', label: 'APIs & integrations', short: 'API',
    line: 'Joining systems I don’t own without inheriting their failures.',
    concepts: ['JSON APIs', 'Contracts between pages and services', 'Deep-link handoffs', 'Physical-to-digital entry points'],
    tech: ['REST', 'WhatsApp links', 'NFC / NDEF', 'QR'],
    evidence: {
      goodstore: [2, 'order() / ready() contract between every product page and the Worker; WhatsApp handoff.'],
      syntap: [2, 'NFC and QR resolve through one route; WhatsApp ordering on the product page.'],
      tablelight: [2, 'QR entry for diners; optional WhatsApp ordering per restaurant.'],
      repeat: [1, 'Dashboard ↔ FastAPI.']
    }
  },
  {
    id: 'data', label: 'Data', short: 'DB',
    line: 'Picking the store by access pattern, then deciding where truth lives.',
    concepts: ['Relational modelling', 'Multi-tenancy', 'Columnar analysis', 'Source of truth'],
    tech: ['PostgreSQL', 'SQLite / D1', 'Polars'],
    evidence: {
      repeat: [2, 'Polars pipeline → PostgreSQL results.'],
      syntap: [2, 'Devices and destinations in D1.'],
      goodstore: [2, 'Orders and funnel events in D1 — the database, not WhatsApp, is the record.'],
      tablelight: [2, 'Restaurants as tenants on one data model.']
    }
  },
  {
    id: 'arch', label: 'System architecture', short: 'ARC',
    line: 'Fewer moving parts, placed where change is expected.',
    concepts: ['Indirection layers', 'Server authority', 'Multi-tenancy', 'Phased delivery', 'Deliberate scope'],
    tech: ['Edge functions', 'Static + API split', 'SaaS tenancy'],
    evidence: {
      syntap: [2, 'Hardware stores a route; destinations change server-side.'],
      goodstore: [2, 'One tracking + ordering contract for every page.'],
      tablelight: [2, 'One platform, many restaurants: onboarding is data.'],
      repeat: [2, 'Pipeline → store → API → dashboard; moving to an always-on host in phases.'],
      rockguy: [1, 'Frontend approved before any backend; out-of-scope features left out on purpose.'],
      nuvela: [1, 'Demo-only by design: no real money can move.']
    }
  },
  {
    id: 'infra', label: 'Deployment & infrastructure', short: 'OPS',
    line: 'Free tiers used well, domains wired correctly, nothing left to babysit.',
    concepts: ['Edge deployment', 'DNS & custom domains', 'Static hosting', 'ARM64 servers', 'Near-zero running cost'],
    tech: ['Cloudflare Workers / D1', 'wrangler', 'Netlify', 'GitHub Pages', 'Oracle Cloud', 'DNS · SSL'],
    evidence: {
      syntap: [2, 'Workers deployed from the terminal with wrangler; site on its own domain.'],
      repeat: [2, 'Oracle Cloud Always Free Ampere A1 migration.'],
      goodstore: [1, 'GitHub Pages + custom domain, Worker API.'],
      rockguy: [1, 'GitHub → Netlify.'],
      nuvela: [1, 'Planned on free infrastructure; the domain is the only cost.']
    }
  },
  {
    id: 'security', label: 'Auth, security & trust', short: 'SEC',
    line: 'Fail closed. Log behaviour, not people. Verify identity with a person in the loop.',
    concepts: ['Password hashing within platform limits', 'Fail-closed verification', 'Identity verification (KYC)', 'Data minimisation', 'Secret hygiene'],
    tech: ['PBKDF2 / WebCrypto', 'Server sessions'],
    evidence: {
      syntap: [2, 'PBKDF2 capped at the Workers maximum; verify never throws open.'],
      nuvela: [2, 'Identity flow: live video checked against an uploaded ID by a person, then marked verified (in progress).'],
      goodstore: [1, 'Never logs typed input; no admin secret in public files.']
    }
  },
  {
    id: 'tools', label: 'Delivery & workflow', short: 'DEV',
    line: 'Plain tools, used deliberately — and the work written down.',
    concepts: ['Version control', 'Phased delivery with sign-off', 'Written handover notes', 'Reproducible deploys'],
    tech: ['Git', 'GitHub', 'VS Code', 'wrangler', 'Vite', 'npm'],
    evidence: {
      rockguy: [2, 'Phases signed off by the client before the next begins.'],
      repeat: [2, 'A written report after every upgrade phase; no deploy without sign-off.'],
      goodstore: [1, 'Launch notes listing changes and remaining risks.'],
      syntap: [1, 'wrangler CLI deploys straight from VS Code’s terminal.']
    }
  }
];
