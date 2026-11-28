/* =====================================================================
   The Bench's file system.
   provenance:
     excerpt — copied from a public repository (lightly trimmed / reformatted)
     sketch  — reconstructed to explain a design; production source is private
     doc     — written for this portfolio
     source  — this website's real source, injected at build time
   notes: { match: 'text on the line', text: 'margin note' }
   ===================================================================== */

export const WORKSPACES = [
  { id: 'profile', label: 'Profile', hint: 'Who, what, where from' },
  { id: 'projects', label: 'Projects', hint: 'Code from the work' },
  { id: 'system', label: 'This site', hint: 'The page inspecting itself' }
];

export const FILES = [
  /* ------------------------------------------------------------ profile */
  {
    path: 'profile/README.md', lang: 'md', provenance: 'doc', title: 'How to use the Bench',
    content: `# The Bench

A workbench for reading my work the way an engineer would:
as files, with notes in the margin.

## Moving around
- Pick a workspace on the left: Profile, Projects, This site.
- Open files from the index. Tabs keep what you've opened.
- Lines with a ◆ in the gutter carry a margin note. Select it.

## The terminal
Type \`help\`. A few worth trying:

    projects          list the work
    open syntap       open a project dossier
    lab tablelight    trace a system in the Architecture Lab
    cat record.json   print a file
    measure           real numbers from this page, right now

## Keys
    Ctrl/⌘ K   command palette (anywhere on the site)
    Ctrl/⌘ P   quick-open a file
    Alt ← →    previous / next tab
    Ctrl/⌘ \`   focus the terminal
`,
    notes: [{ match: 'measure', text: 'Not decoration: `measure` reads the Performance API of the page you are on.' }]
  },
  {
    path: 'profile/engineer.cs', lang: 'cs', provenance: 'doc', title: 'The short version, in the language I started with',
    content: `// engineer.cs — the short version, in the language I started with.
namespace Fathiu;

public sealed record Engineer(
    string Name,
    string Role,
    string Base,
    IReadOnlyList<string> Roots,
    IReadOnlyList<string> Now)
{
    public static Engineer Current => new(
        Name:  "Mustapha Fathiu",
        Role:  "Software Engineer",
        Base:  "Nigeria · remote · UTC+01:00",
        Roots: ["C#", ".NET", "backend services"],
        Now:   ["TypeScript", "React", "Cloudflare Workers",
                "PostgreSQL", "Python / FastAPI"]);

    // Habits that survived the move from backend to everything.
    public IEnumerable<string> Habits()
    {
        yield return "Put an indirection where things will change.";
        yield return "Let the server decide what things cost.";
        yield return "Validate at the boundary, in words people understand.";
        yield return "Respect the platform's real limits.";
        yield return "Write down what is still broken.";
    }
}
`,
    notes: [
      { match: 'Roots:', text: 'Professional .NET work at Walure Capital and Nupat Technologies.' },
      { match: 'Habits()', text: 'Each habit maps to a real decision — see /principles on the page.' }
    ]
  },
  {
    path: 'profile/record.json', lang: 'json', provenance: 'doc', title: 'Background',
    content: `{
  "name": "Mustapha Fathiu",
  "role": "Software Engineer",
  "now": {
    "mode": "Independent",
    "building": ["Syntap", "Nuvela", "Tablelight", "GoodStore", "REPEAT"],
    "available": "Remote roles and contract work",
    "clients": ["The Rock Guy TX", "DAMIS", "ISOBAT"]
  },
  "previously": [
    { "company": "Walure Capital",     "role": ".NET Developer", "stack": ["C#", ".NET"] },
    { "company": "Nupat Technologies", "role": ".NET Developer", "stack": ["C#", ".NET"] }
  ],
  "education": {
    "school": "Nile University of Nigeria",
    "programme": "B.Sc. Software Engineering",
    "started": 2024
  },
  "links": {
    "github": "github.com/bolaji0",
    "linkedin": "linkedin.com/in/mustapha-fathiu-7a85a422b",
    "email": "bjmustapha48@gmail.com"
  }
}
`,
    notes: [{ match: '"previously"', text: 'Dates are left out deliberately rather than guessed. Ask me.' }]
  },
  {
    path: 'profile/stack.yaml', lang: 'yaml', provenance: 'doc', title: 'Tools, grouped by what they are for',
    content: `# Grouped by job, not by hype. Evidence for each lives in /signal.
languages:
  - C#            # where I started
  - TypeScript
  - JavaScript
  - Python
  - SQL
backend:
  - .NET
  - Cloudflare Workers
  - FastAPI
  - Node.js / Express
data:
  - PostgreSQL
  - Cloudflare D1 (SQLite)
  - Workers KV
  - Polars
frontend:
  - React
  - TanStack Query
  - Vite
  - Tailwind CSS
  - GSAP          # when motion earns it
platforms:
  - Supabase
  - Cloudflare (Workers, Pages, D1, KV)
  - Netlify
  - GitHub Pages
  - Oracle Cloud (ARM64)
`,
    notes: [{ match: 'GSAP', text: 'This site uses none: CSS + the Web Animations API cover it.' }]
  },

  /* ----------------------------------------------------------- projects */
  {
    path: 'projects/syntap/route.js', lang: 'js', provenance: 'sketch', project: 'syntap', title: 'Routing Worker — the idea in 30 lines',
    content: `// Sketch of Syntap's routing Worker. Illustrates the design;
// the production source is private.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const deviceId = url.pathname.split('/').pop();

    // The chip stores THIS route — never the destination.
    const device = await env.DB
      .prepare('SELECT destination, active FROM devices WHERE id = ?')
      .bind(deviceId)
      .first();

    if (!device || !device.active) {
      return Response.redirect(new URL('/unavailable', url), 302);
    }

    // Change the row, and every printed stand follows.
    return Response.redirect(device.destination, 302);
  }
};
`,
    notes: [
      { match: 'never the destination', text: 'The whole product is this indirection. Link rot becomes a database update.' },
      { match: '.bind(deviceId)', text: 'Bound parameters — the ID comes from the URL, so it is untrusted input.' },
      { match: "'/unavailable'", text: 'A dead device degrades to a page that explains itself, not an error.' }
    ]
  },
  {
    path: 'projects/syntap/password.js', lang: 'js', provenance: 'sketch', project: 'syntap', title: 'The 100,000-iteration bug',
    content: `// Admin login crashed in production-like testing: the original code
// asked crypto.subtle for 210,000 PBKDF2 iterations. Cloudflare Workers
// caps PBKDF2 at 100,000 and throws NotSupportedError above that.
const MAX_ITERATIONS = 100_000; // platform limit on Workers

export async function hashPassword(password, salt, iterations = MAX_ITERATIONS) {
  const cost = Math.min(iterations, MAX_ITERATIONS);
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: cost }, key, 256
  );
  return { hash: new Uint8Array(bits), iterations: cost };
}

export async function verifyPassword(password, stored) {
  try {
    const { hash } = await hashPassword(password, stored.salt, stored.iterations);
    return timingSafeEqual(hash, stored.hash);
  } catch {
    return false; // fail closed: an error must never mean "logged in"
  }
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
`,
    notes: [
      { match: 'MAX_ITERATIONS = 100_000', text: 'The real bug and the real fix. The number comes from the runtime, not a blog post.' },
      { match: 'return false; // fail closed', text: 'Before the fix, verify threw — taking the login down instead of refusing it.' },
      { match: 'diff |= a[i] ^ b[i]', text: 'Constant-time comparison so response time does not leak how much matched.' }
    ]
  },
  {
    path: 'projects/syntap/config.js', lang: 'js', provenance: 'excerpt', project: 'syntap', origin: 'bolaji0/syntap · script.js', title: 'Config-driven product page',
    content: `/* =========================================================
   Syntap — website scripts (shared by index.html and review.html)
   Every wiring function checks for its elements first, so it's
   safe to load this same file on both pages.
   ========================================================= */
const PRODUCT_CONFIG = {
  productName: "Syntap Review Stand",
  whatsappNumber: /* configured */ "",
  currency: "₦",
  packages: [
    { id: "single",   name: "1 Stand",  quantity: 1, price: 30000,  unitNote: "Try it at one location" },
    { id: "double",   name: "2 Stands", quantity: 2, price: 50000,  unitNote: "Most popular for small outlets", badge: "Most Popular" },
    { id: "business", name: "5 Stands", quantity: 5, price: 120000, unitNote: "Best value per stand" }
  ]
};

/* Illustrative destinations for the homepage "one tap" visuals only —
   not a live feed of any device. */
const IDEA_DESTINATIONS = ["Google Review", "Payment", "Menu", "Contact", "More"];
`,
    notes: [
      { match: 'checks for its elements first', text: 'One script, two pages, no build step — each wiring function is guarded.' },
      { match: 'not a live feed', text: 'Honesty written into the code, not just the copy.' }
    ]
  },
  {
    path: 'projects/goodstore/LAUNCH_NOTES.md', lang: 'md', provenance: 'excerpt', project: 'goodstore', origin: 'bolaji0/goodstore · TrioGroom/LAUNCH_NOTES.txt', title: 'Shipping with the risks written down',
    content: `GoodStore TrioGroom launch integration patch

Changes:
- Matches D1 pricing: 1=25000, 2=45000, 3=65000; free delivery.
- Uses GoodStore.order() and GoodStore.ready() from actual Worker tracker.
- Reads order.id, product_price, delivery_charge and amount_due from API response.
- Uses supported form_validation_error event.
- Adds section-view and video playback tracking.

Test actual hosted page and test order on phone and desktop before advertising.
No admin secret belongs in public files.

IMPORTANT remaining backend risks: no order idempotency, rate limiting or anti-bot protection.
Current tracker uses localStorage without try/catch; restricted browsers may fail.
Current backend rejects sessions that fail, which prevents checkout even when order fields are valid.
CORS currently falls back to * for unlisted origins.
`,
    notes: [
      { match: 'Matches D1 pricing', text: 'The database is the price list. The page follows it.' },
      { match: 'amount_due from API response', text: 'Server-authoritative totals.' },
      { match: 'IMPORTANT remaining backend risks', text: 'Known risks are cheaper than hidden ones.' }
    ]
  },
  {
    path: 'projects/nuvela/README.md', lang: 'md', provenance: 'doc', project: 'nuvela', title: 'Nuvela — a fintech wallet, honestly a demo',
    content: `# Nuvela

Multi-currency wallet, built from an empty repo for a fintech
application. React + TypeScript.

## Ground rules
- Demo money only. No real funds move, and the UI says so.
- Currency is the core of the product, not an add-on.
- Free infrastructure; the domain is the only cost.

## Identity (in progress)
1. Customer uploads an identity document.
2. Customer records a live video.
3. A person compares the two.
4. Only then is the account marked verified in the database.

Why a person: verification is a decision with consequences.
Automate it later, once the manual process is understood.
`,
    notes: [
      { match: 'Demo money only', text: 'A fintech demo that could pass for a live service is a liability. This one cannot.' },
      { match: '4. Only then', text: 'Verified is a state written by a deliberate action — never a default.' }
    ]
  },
  {
    path: 'projects/rockguy/SCOPE.md', lang: 'md', provenance: 'doc', project: 'rockguy', title: 'Client work: scope as a design decision',
    content: `# The Rock Guy TX — scope

Client: rock and aggregate supplier, Texas.
Brief: a site good enough that the next client wants one too.

## In
- Multi-page website
- Admin: simple CRUD over site content
- Enquiries delivered by email

## Out, on purpose
- Delivery tracking
- Contractor portal

## Phases
1. Frontend, shown to the owner as a working demo.
2. Owner approval.
3. Backend: APIs, database, admin, email.

## History
Earlier design directions were rejected. The frontend was
restarted from scratch instead of patched.

Code: GitHub. Hosting: Netlify.
`,
    notes: [
      { match: '## Out, on purpose', text: 'Saying no to features is part of the build. Each one left out is one the owner never has to maintain.' },
      { match: '2. Owner approval.', text: 'No backend is written for a design that might still change.' },
      { match: 'restarted from scratch', text: 'Patching a direction the client rejected costs more than starting clean.' }
    ]
  },
  {
    path: 'projects/tablelight/README.md', lang: 'md', provenance: 'doc', project: 'tablelight', title: 'Tablelight — one platform, many restaurants',
    content: `# Tablelight

Digital menus and menu management, sold to restaurants.
Status: in development, running locally.

## Shape
- Multi-tenant: every restaurant is a tenant on one platform.
- Diners scan a QR code at the table. No app, no account.
- Staff manage their own menu from an admin dashboard.
- Optional WhatsApp ordering, switched on per restaurant.

## Why multi-tenant
One site per restaurant means one deployment per sale.
On a shared platform, a new restaurant is a row of data.
`,
    notes: [
      { match: 'Multi-tenant:', text: 'The decision that makes it a product instead of a run of client sites.' },
      { match: 'a new restaurant is a row of data', text: 'Onboarding cost goes to near zero.' }
    ]
  },
  {
    path: 'projects/repeat/README.md', lang: 'md', provenance: 'doc', project: 'repeat', title: 'REPEAT — research, not trading',
    content: `# REPEAT — Market Memory Laboratory

Question: do recurring candlestick patterns in EUR/USD, GBP/USD
and USD/JPY carry information beyond base rates?

Research only. No live or real-money trading.

## Stack
- Pipeline:   Python, Polars
- Storage:    PostgreSQL
- API:        FastAPI
- Dashboard:  React, TypeScript, Vite

## Operations
- Free resources only: no paid data subscriptions, no paid cloud.
- Moving to Oracle Cloud Always Free (Ampere A1, ARM64, 2 OCPU, 12 GB).
- Work happens in controlled phases with a report after each.
- No deployment or cloud change without explicit authorisation.

Repository: private. Walkthrough on request.
`,
    notes: [{ match: 'beyond base rates', text: 'The baseline is the point. Most pattern claims never test against it.' }]
  }
];

/* Files from this website's own source, filled at build time (self.json). */
export const SELF_FILES = [
  { path: 'system/build.mjs', lang: 'js', title: 'The build script that produced this page' },
  { path: 'system/lab.js', lang: 'js', title: 'Architecture Lab renderer' },
  { path: 'system/tokens.css', lang: 'css', title: 'Design tokens' },
  { path: 'system/terminal.js', lang: 'js', title: 'The terminal you are using' }
];
