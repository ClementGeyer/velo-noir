# Velo Noir

Concept direct-to-consumer storefront for **Velo Noir**, a fictional urban electric-bike brand. It's a dark, industrial site with interactive SVG bikes, a shareable configurator, a reservation drawer and a four-city test-ride booking flow. It's built as a fully static site for Cloudflare Pages.

> Showcase project. The brand, studios, prices and availability are all fictional sample data. Nothing is charged or sent anywhere.

**Stack:** Next.js 16 (App Router, `output: "export"`) · React 19 · TypeScript (`strict`) · CSS Modules + design tokens · `next/font` (self-hosted at build time). No external images, no runtime APIs, no tracking.

## Local development

Requires **Node.js 20** (see `.nvmrc`; `engines` asks for `>=20.9.0`).

```bash
nvm use          # Node 20
npm install
npm run dev      # dev server at http://localhost:3000
npm run lint     # ESLint (next/core-web-vitals + TypeScript)
npm run build    # type-check + static export to ./out
npm start        # preview ./out locally (npx serve out)
```

## Routes & interactive features

| Route | What's there |
| --- | --- |
| `/` | Hero with an interactive `BikeShowcaseSvg` and frame-colour swatches. Below it: a 4-column telemetry strip, the Noir One / Noir Cargo comparison with an expandable full-spec table, a commute savings calculator (distance slider, commute mode, days per week), and the studio strip. |
| `/configure/` | Configurator for model, frame colour, battery and accessories. Weight, range, price and the build code update live. Every build is stored in the URL (`?model=one&color=olive&battery=extended&addons=rack,lights`), so you can copy and share the link. A sticky dock keeps the total visible on mobile. **Add to Reservation** opens the drawer. |
| `/test-ride/` | Four-step booking for the Paris, Lyon, Bordeaux and Amsterdam studios: studio, bike and rider height, a January 2027 calendar you can navigate with the arrow keys (studios close on Mondays), time slots, and contact details with inline validation. A live summary updates as you go, and a confirmation card closes the flow. |
| `/404` | Custom "Off the map" page (exported as `out/404.html`). |
| Reserve drawer | You can open it from every page through the header **Reserve (n)** button. It has quantity steppers, a refundable deposit summary and a mock checkout with a confirmation view. The cart is saved in `localStorage`. |

### Accessibility & motion

- WCAG AA contrast on every text and UI token: secondary `#A1A1AA` and muted `#8E8E98` ink are ≥ 5.1:1 on every surface, `#0B0B0D` on acid lime is 16.6:1, and form-control borders (`--border-control`) are ≥ 3:1.
- Semantic landmarks, one `<h1>` per route, a skip link, and a lime `:focus-visible` ring on everything you can reach with the keyboard. The drawer is a focus-trapped `dialog` that closes with Escape. Live totals and counters use `aria-live="polite"`.
- Every interactive control is at least 44×44 px, including the calendar cells at a 360 px viewport.
- All state changes use the same `150ms ease` timing (`--motion-fast` / `--motion-ease`). `prefers-reduced-motion: reduce` turns off smooth scrolling, transitions, keyframe animations and decorative transforms.

## Deploying to Cloudflare Pages

Create a Pages project from this repository with these settings:

| Setting | Value |
| --- | --- |
| Framework preset | `Next.js (Static HTML Export)` (or `None`) |
| Build command | `npm run build` |
| Build output directory | `out` |
| Node.js version | `20`. Set the environment variable `NODE_VERSION=20`, or let Pages read it from `.nvmrc`. |

`next.config.ts` sets `output: "export"`, `trailingSlash: true` and `images.unoptimized: true`. The build therefore writes plain files, such as `out/index.html`, `out/configure/index.html`, `out/test-ride/index.html`, `out/404.html` and `out/icon.svg`. Pages serves them as-is, and serves `404.html` for unknown paths. You don't need any Functions, adapters or `wrangler` configuration.
