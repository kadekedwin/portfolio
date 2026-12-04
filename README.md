# Edwin's portfolio

A single-page portfolio with a terminal look: an ASCII wave field that reacts to the cursor, a `fetch`-style card, a GitHub contribution calendar, experience and contact.

Built with Vite and plain TypeScript, no framework. Fonts are Geist and JetBrains Mono from Google Fonts.

## Development

```bash
npm install
npm run dev
```

- Content (intro, experience, projects, contact) lives in `index.html`.
- Styles are in `src/style.css`, behaviour (wave field, clock, calendar, copy button) in `src/main.ts`.
- `npm run build` first runs `scripts/contributions.mjs`, which refreshes `src/contributions.json` from the public GitHub calendar of `kadekedwin`. If GitHub can't be reached, the committed snapshot is used.

## Deployment

The site is hosted on Cloudflare Workers as static assets (`wrangler.jsonc`, no Worker script). Cloudflare Workers Builds is connected to this repo and deploys every push to `main`:

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`

GitHub Actions (`.github/workflows/ci.yml`) only lints and builds. To deploy by hand:

```bash
npx wrangler login
npm run deploy
```

The previous Next.js site is kept in the `archive/v1-nextjs` branch and the `v1-nextjs` tag.
