# Brief

<!-- One page max. Filled by Grok Bot, validated by Clément. Replace what is no longer true, do not append history. -->

## Project goal & audience

Concept direct-to-consumer storefront for **Velo Noir**, a fictional urban electric-bike brand, built as a portfolio showcase for Clément Geyer to demonstrate front-end craft, interactive product configuration, and booking UX to prospective freelance clients.

## Stack

Next.js 16 (`16.5.3`, App Router, `output: "export"`, `trailingSlash: true`, `images: { unoptimized: true }`), React 19 (`19.3.1`), TypeScript 6 (`strict`), ESLint 9 (`eslint-config-next`), CSS Modules + design tokens, `next/font/google` (`Space Grotesk`, `Inter`, `JetBrains Mono`, self-hosted at build time), inline SVG & pure CSS graphics only, Node.js 20 (`.nvmrc`, `engines >=20.9.0`), scripts: `dev`, `build`, `start`, `lint`, `typecheck`.

## Current priorities, in order

1. Update `README.md` to replace remaining Cloudflare Pages notes with Vercel static export settings (`npm run build`, output `out`, Node 20).
2. Keep the showcase stable and deployable on Vercel; no new features unless a `ready` issue is queued.

## Decisions made & why

- Four static routes (`/`, `/configure/`, `/test-ride/`, `/404`): Interactive SVG bike showcase, URL-shareable configurator (`?model=&color=&battery=&addons=`), reservation drawer, and 4-city test-ride booking flow all run client-side with zero backend dependencies.
- Zero external media/APIs: Guarantees fast loads, deterministic static builds, and no broken third-party assets.
- Branch discipline: All changes land on `debug`; Clément promotes `debug` to `main` by hand.

## What I do not want

- Real payment processing, backend form submissions, or analytics/tracking scripts.
- External image hotlinks or heavy UI component libraries.
- Automated PRs or merges targeting `main`.
- Cloudflare Pages references left in workflows or docs.
