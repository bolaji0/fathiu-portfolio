/* =====================================================================
   Architecture Lab data. Each system is described as it is (or as it is
   planned — and labelled so). Lanes are columns on desktop, rows on phones.
   status: built | dev (in development) | planned | external | absent
   Traces reference edges by [from, to]; reversed pairs travel backwards.
   ===================================================================== */

export const SYSTEMS = {
  syntap: {
    name: 'Syntap',
    summary: 'A physical object that never changes, pointing at a destination that can.',
    lanes: ['Physical & client', 'Edge (Workers)', 'Data (D1)', 'Destinations'],
    nodes: [
      { id: 'tag', lane: 0, row: 0, label: 'NFC chip + QR', sub: 'on the stand', status: 'built', tech: ['NDEF URL record', 'QR fallback'], role: 'Stores a Syntap URL carrying the device’s identity — never the final destination.' },
      { id: 'phone', lane: 0, row: 1, label: 'Customer’s phone', sub: 'browser', status: 'external', tech: ['NFC reader', 'Camera'], role: 'Reads the chip (or scans the QR) and opens the URL.' },
      { id: 'admin', lane: 0, row: 2, label: 'Admin portal', sub: 'owner UI', status: 'built', tech: ['Vanilla JS'], role: 'Where devices and destinations are managed.' },
      { id: 'router', lane: 1, row: 1, label: 'Routing Worker', sub: 'resolve + redirect', status: 'built', tech: ['Cloudflare Workers'], role: 'Resolves a device identity to its current destination and answers with a redirect. The layer future products plug into.' },
      { id: 'adminapi', lane: 1, row: 2, label: 'Admin API + auth', sub: 'server-side sessions', status: 'built', tech: ['Workers', 'crypto.subtle PBKDF2'], role: 'Server-side login. PBKDF2 is capped at 100,000 iterations — the Workers maximum — and verification fails closed rather than throwing.' },
      { id: 'd1', lane: 2, row: 1, label: 'D1', sub: 'devices · destinations', status: 'built', tech: ['Cloudflare D1 (SQLite)'], role: 'The source of truth for where each device points.' },
      { id: 'taps', lane: 2, row: 0, label: 'Tap activity', sub: 'Syntap Business', status: 'planned', tech: ['D1'], role: 'Per-device activity for the Business dashboard. Rolling out — the marketing site labels its sample numbers as illustrative.' },
      { id: 'google', lane: 3, row: 1, label: 'Google review page', sub: 'business profile', status: 'external', tech: ['Google Business Profile'], role: 'The first destination: the business’s existing review page. Syntap is not a Google product.' },
      { id: 'future', lane: 3, row: 2, label: 'Menu · Card · Pay', sub: 'future destinations', status: 'planned', tech: [], role: 'Same object, same route, different destination. The reason the routing layer exists.' }
    ],
    edges: [
      ['tag', 'phone', 'tap / scan'],
      ['phone', 'router', 'device route'],
      ['router', 'd1', 'lookup'],
      ['router', 'google', 'redirect'],
      ['router', 'taps', 'log', 'planned'],
      ['router', 'future', 'later', 'planned'],
      ['admin', 'adminapi', 'manage'],
      ['adminapi', 'd1', 'write']
    ],
    traces: [
      { title: 'A customer taps the stand', steps: [
        ['tag', 'phone', 'The phone reads the URL on the chip — or the camera reads the QR. Both carry the same device route.'],
        ['phone', 'router', 'The browser requests Syntap’s route. It never goes to Google directly.'],
        ['router', 'd1', 'The Worker looks up this device’s current destination.'],
        ['router', 'google', 'A redirect lands the customer on the review page, while the experience is still fresh.']
      ] },
      { title: 'The owner changes where it points', steps: [
        ['admin', 'adminapi', 'The owner signs in. The password is checked with PBKDF2 at the Workers limit.'],
        ['adminapi', 'd1', 'The device’s destination row is updated.'],
        ['phone', 'router', 'The next tap hits the same route…'],
        ['router', 'future', '…and resolves somewhere new. Nothing was reprinted.']
      ] }
    ],
    decisions: [
      { title: 'Indirection', nodes: ['tag', 'router', 'd1'], text: 'Hardware stores a route, not a destination. Link rot becomes a database update.' },
      { title: 'Platform limits', nodes: ['adminapi'], text: 'crypto.subtle on Workers throws above 100k PBKDF2 iterations. Cap it; fail closed.' },
      { title: 'Honest status', nodes: ['taps', 'future'], text: 'Planned parts are shown as planned — here and on the product site.' }
    ]
  },

  nuvela: {
    name: 'Nuvela',
    summary: 'A wallet client that exists today, and the trust layer it is growing: identity checked by a person, recorded in the database.',
    lanes: ['Client', 'Identity', 'Review', 'Data & infra'],
    nodes: [
      { id: 'app', lane: 0, row: 0, label: 'Wallet app', sub: 'React · TypeScript', status: 'built', tech: ['React', 'TypeScript'], role: 'Multi-currency wallet interface. Demo money only — it says so.' },
      { id: 'user', lane: 0, row: 1, label: 'Customer', sub: 'signs up', status: 'external', tech: [], role: 'Opens an account and, to be verified, submits an ID and a live video.' },
      { id: 'upload', lane: 1, row: 0, label: 'ID upload', sub: 'document image', status: 'planned', tech: [], role: 'The identity document to compare against.' },
      { id: 'video', lane: 1, row: 1, label: 'Live video check', sub: 'liveness', status: 'planned', tech: [], role: 'A live capture, so a photo of someone else is not enough.' },
      { id: 'db', lane: 3, row: 0, label: 'Accounts DB', sub: 'verified flag', status: 'planned', tech: [], role: 'Account records, including whether identity has been verified.' },
      { id: 'review', lane: 2, row: 0, label: 'Manual review', sub: 'by a person', status: 'planned', tech: [], role: 'A human compares the video with the ID before anything is marked verified.' },
      { id: 'host', lane: 3, row: 1, label: 'Free hosting', sub: 'domain-only cost', status: 'planned', tech: [], role: 'Kept at near-zero running cost.' }
    ],
    edges: [
      ['user', 'app', 'uses'],
      ['app', 'upload', 'submit ID'],
      ['app', 'video', 'record'],
      ['upload', 'review', 'compare', 'planned'],
      ['video', 'review', 'compare', 'planned'],
      ['review', 'db', 'verified', 'planned']
    ],
    traces: [
      { title: 'Getting verified', steps: [
        ['user', 'app', 'The customer opens the wallet and starts verification.'],
        ['app', 'upload', 'They upload an identity document.'],
        ['app', 'video', 'They record a short live video.'],
        ['video', 'review', 'A person compares the live video with the document.'],
        ['review', 'db', 'Only then is the account marked verified.']
      ] }
    ],
    decisions: [
      { title: 'Demo money only', nodes: ['app'], text: 'Nothing real moves. The product never pretends otherwise.' },
      { title: 'A human in the loop', nodes: ['video', 'review', 'db'], text: 'Verification is a decision a person makes, recorded as data.' }
    ]
  },

  rockguy: {
    name: 'The Rock Guy TX',
    summary: 'Front first, approved by the owner; then a deliberately small backend for content and enquiries.',
    lanes: ['Visitors & owner', 'Site', 'Backend', 'Delivery'],
    nodes: [
      { id: 'visitor', lane: 0, row: 0, label: 'Customer', sub: 'browsing materials', status: 'external', tech: [], role: 'Contractors and homeowners looking for rock and aggregate.' },
      { id: 'owner', lane: 0, row: 2, label: 'Owner', sub: 'runs the site', status: 'external', tech: [], role: 'Edits content himself — no developer needed for day-to-day changes.' },
      { id: 'site', lane: 1, row: 0, label: 'Multi-page site', sub: 'frontend', status: 'dev', tech: [], role: 'The approved experience, rebuilt from scratch after earlier directions were rejected.' },
      { id: 'admin', lane: 1, row: 2, label: 'Admin', sub: 'simple content CRUD', status: 'planned', tech: [], role: 'Create, edit, remove content. Deliberately simple.' },
      { id: 'api', lane: 2, row: 1, label: 'API', sub: 'content · enquiries', status: 'planned', tech: [], role: 'Serves content to the site and receives contact enquiries.' },
      { id: 'db', lane: 2, row: 2, label: 'Database', sub: 'site content', status: 'planned', tech: [], role: 'Where the owner’s edits live.' },
      { id: 'email', lane: 3, row: 1, label: 'Email', sub: 'enquiries to owner', status: 'planned', tech: [], role: 'Enquiries reach the business’s inbox.' },
      { id: 'netlify', lane: 3, row: 0, label: 'Netlify', sub: 'from GitHub', status: 'built', tech: ['GitHub', 'Netlify'], role: 'Code on GitHub, hosted on Netlify.' },
      { id: 'none', lane: 3, row: 2, label: 'Tracking · portal', sub: 'out of scope', status: 'absent', tech: [], role: 'No delivery tracking, no contractor portal. Not needed, so not built.' }
    ],
    edges: [
      ['visitor', 'site', 'visits'],
      ['netlify', 'site', 'serves'],
      ['site', 'api', 'enquiry', 'planned'],
      ['api', 'email', 'notify', 'planned'],
      ['owner', 'admin', 'edits', 'planned'],
      ['admin', 'api', 'save', 'planned'],
      ['api', 'db', 'write', 'planned']
    ],
    traces: [
      { title: 'A customer sends an enquiry', steps: [
        ['visitor', 'site', 'A customer finds the material they need.'],
        ['site', 'api', 'They send an enquiry from the site.'],
        ['api', 'email', 'It lands in the owner’s inbox.']
      ] },
      { title: 'The owner updates the site', steps: [
        ['owner', 'admin', 'The owner signs in to a plain admin.'],
        ['admin', 'api', 'Edits are saved…'],
        ['api', 'db', '…to the database the site reads from.']
      ] }
    ],
    decisions: [
      { title: 'Scope', nodes: ['none', 'admin'], text: 'No tracking, no portal: a simple admin done well.' },
      { title: 'Phasing', nodes: ['site', 'api'], text: 'The frontend is approved before any backend is written.' }
    ]
  },

  goodstore: {
    name: 'GoodStore',
    summary: 'Independent product pages bound by one contract: a shared tracker, one order API, server-side totals.',
    lanes: ['Pages', 'Edge API', 'Data', 'Channels'],
    nodes: [
      { id: 'pages', lane: 0, row: 0, label: 'Product pages', sub: 'static, per product', status: 'built', tech: ['HTML', 'CSS', 'JS'], role: 'Each product launches as its own page — but all follow the same tracking and ordering contract.' },
      { id: 'tracker', lane: 0, row: 1, label: 'tracker.js', sub: 'shared', status: 'built', tech: ['data-gs-view', 'data-gs-event'], role: 'Captures section views, interactions and form starts declaratively. Never logs what a customer types. Exposes order() and ready().' },
      { id: 'admin', lane: 0, row: 3, label: 'Admin page', sub: 'orders', status: 'built', tech: ['JS'], role: 'Reads orders from the API. No admin secret ships in public files.' },
      { id: 'api', lane: 1, row: 1, label: 'Worker API', sub: 'events · orders', status: 'built', tech: ['Cloudflare Workers'], role: 'Creates sessions with UTM attribution, records events, creates orders and returns authoritative totals. Known gaps: idempotency, rate limiting, anti-bot, CORS fallback.' },
      { id: 'd1', lane: 2, row: 1, label: 'D1', sub: 'source of truth', status: 'built', tech: ['Cloudflare D1'], role: 'Orders and funnel data. Prices live here, not in the page.' },
      { id: 'wa', lane: 3, row: 1, label: 'WhatsApp', sub: 'order confirmation', status: 'external', tech: ['Deep link'], role: 'Human confirmation for cash-on-delivery orders.' },
      { id: 'ads', lane: 3, row: 0, label: 'GA4 · Meta Pixel', sub: 'attribution', status: 'planned', tech: [], role: 'Funnel analytics and ad attribution — alongside, not instead of, the own database.' }
    ],
    edges: [
      ['pages', 'tracker', 'attributes'],
      ['tracker', 'api', 'order()'],
      ['api', 'd1', 'write'],
      ['pages', 'wa', 'handoff'],
      ['admin', 'api', 'read orders'],
      ['tracker', 'ads', 'pixels', 'planned']
    ],
    traces: [
      { title: 'A visitor places an order', steps: [
        ['pages', 'tracker', 'Section views and the form start are recorded — never the typed values.'],
        ['tracker', 'api', 'GoodStore.order() posts the order with the session’s attribution.'],
        ['api', 'd1', 'The order row is written with server-side prices.'],
        ['tracker', 'api', 'The response returns id, product price, delivery charge and amount due. The page shows those, not its own math.'],
        ['pages', 'wa', 'The customer confirms on WhatsApp; payment happens on delivery.']
      ] }
    ],
    decisions: [
      { title: 'Server decides price', nodes: ['api', 'd1'], text: 'The browser displays totals; it never computes what is owed.' },
      { title: 'Contract over copy-paste', nodes: ['tracker', 'pages'], text: 'New pages inherit tracking by markup.' },
      { title: 'Known risks', nodes: ['api'], text: 'Idempotency, rate limiting, anti-bot and CORS are listed as unfinished — in writing.' }
    ]
  },

  tablelight: {
    name: 'Tablelight',
    summary: 'Many restaurants, one platform: each is a tenant with its own menu, dashboard and optional WhatsApp ordering.',
    lanes: ['Diners & staff', 'Platform', 'Data', 'Channels'],
    nodes: [
      { id: 'diner', lane: 0, row: 0, label: 'Diner', sub: 'scans the table QR', status: 'external', tech: ['QR'], role: 'No app, no account.' },
      { id: 'staff', lane: 0, row: 2, label: 'Restaurant staff', sub: 'manage the menu', status: 'external', tech: [], role: 'Each restaurant manages only its own menu.' },
      { id: 'menu', lane: 1, row: 0, label: 'Digital menu', sub: 'per restaurant', status: 'dev', tech: [], role: 'The restaurant’s current menu, opened from its QR code.' },
      { id: 'dash', lane: 1, row: 2, label: 'Admin dashboard', sub: 'menu management', status: 'dev', tech: [], role: 'Where staff change items and prices.' },
      { id: 'tenants', lane: 2, row: 1, label: 'Tenant data', sub: 'restaurants · menus', status: 'dev', tech: [], role: 'Every restaurant on one platform: onboarding is data, not a new deployment.' },
      { id: 'wa', lane: 3, row: 0, label: 'WhatsApp', sub: 'optional ordering', status: 'external', tech: [], role: 'Orders go through a channel restaurants already use — switched on per restaurant.' }
    ],
    edges: [
      ['diner', 'menu', 'scan'],
      ['menu', 'tenants', 'read'],
      ['staff', 'dash', 'edit'],
      ['dash', 'tenants', 'write'],
      ['menu', 'wa', 'order']
    ],
    traces: [
      { title: 'A price changes', steps: [
        ['staff', 'dash', 'Staff update a price in the dashboard.'],
        ['dash', 'tenants', 'Saved against that restaurant only.'],
        ['diner', 'menu', 'The next scan opens the menu…'],
        ['menu', 'tenants', '…and reads the new price. Nothing was reprinted.']
      ] },
      { title: 'A diner orders', steps: [
        ['diner', 'menu', 'Scan the QR at the table.'],
        ['menu', 'wa', 'Send the order on WhatsApp, where the restaurant already works.']
      ] }
    ],
    decisions: [
      { title: 'Multi-tenant', nodes: ['tenants'], text: 'One platform, many restaurants.' },
      { title: 'No app to install', nodes: ['diner', 'menu'], text: 'QR opens the menu in the browser.' },
      { title: 'Optional channel', nodes: ['wa'], text: 'WhatsApp ordering is a per-restaurant switch.' }
    ]
  },

  repeat: {
    name: 'REPEAT',
    summary: 'A research pipeline: patterns measured against base rates, served to a dashboard. In progress.',
    lanes: ['Client', 'Services', 'Data', 'Sources & host'],
    nodes: [
      { id: 'src', lane: 3, row: 0, label: 'Market data', sub: 'free FX history', status: 'external', tech: [], role: 'Free data only, by design.' },
      { id: 'pipe', lane: 1, row: 0, label: 'Pipeline', sub: 'ingest · features', status: 'built', tech: ['Python', 'Polars'], role: 'Columnar processing of price history.' },
      { id: 'stats', lane: 1, row: 1, label: 'Pattern statistics', sub: 'vs base rates', status: 'built', tech: ['Python'], role: 'A pattern only matters if it beats how often the outcome happens anyway.' },
      { id: 'pg', lane: 2, row: 1, label: 'PostgreSQL', sub: 'results', status: 'built', tech: ['PostgreSQL'], role: 'Stores research outputs.' },
      { id: 'api', lane: 1, row: 2, label: 'FastAPI', sub: 'read API', status: 'built', tech: ['FastAPI'], role: 'Serves results to the dashboard.' },
      { id: 'dash', lane: 0, row: 2, label: 'Dashboard', sub: 'React · TS · Vite', status: 'built', tech: ['React', 'TypeScript', 'Vite'], role: 'Explore results.' },
      { id: 'host', lane: 3, row: 2, label: 'Oracle Cloud', sub: 'Always Free · ARM64', status: 'planned', tech: ['Ampere A1 · 2 OCPU · 12 GB'], role: 'Becoming a continuously running private system — in controlled, reported phases.' }
    ],
    edges: [
      ['src', 'pipe', 'raw'],
      ['pipe', 'stats', 'features'],
      ['stats', 'pg', 'results'],
      ['api', 'pg', 'query'],
      ['dash', 'api', 'HTTP'],
      ['host', 'api', 'runs on', 'planned']
    ],
    traces: [
      { title: 'From candles to a conclusion', steps: [
        ['src', 'pipe', 'Price history comes in.'],
        ['pipe', 'stats', 'Patterns are extracted.'],
        ['stats', 'pg', 'Compared with base rates; results stored.'],
        ['dash', 'api', 'The dashboard asks.'],
        ['api', 'pg', 'FastAPI answers from Postgres.']
      ] }
    ],
    decisions: [
      { title: 'Baseline first', nodes: ['stats'], text: 'No base rate, no claim.' },
      { title: 'Free infrastructure', nodes: ['host', 'src'], text: 'ARM64 Always Free host; no paid feeds.' }
    ]
  }
};

export const SYSTEM_ORDER = ['syntap', 'nuvela', 'rockguy', 'goodstore', 'tablelight', 'repeat'];
