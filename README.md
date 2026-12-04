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

Pushing to `main` runs `.github/workflows/ci-cd-prod.yml`: lint and build, publish the image to GHCR, then deploy over SSH with docker compose. The image is nginx serving the static build on port 3000.

```bash
docker build -t portfolio:latest .
docker compose --env-file .env.docker up -d
```

The previous Next.js version is kept at tag `v1-nextjs`.
