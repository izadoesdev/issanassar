# Issa Nassar

The portfolio runs on Bun 1.4.5 and [Halftone](https://github.com/izadoesdev/halftone/tree/4a6d12698048a90c4caedd8fc8f6e2f68740b7c0). Run `bun install --frozen-lockfile`, then `bun run dev` and open http://127.0.0.1:4384/. Keep that server running and refresh the same tab after edits. Halftone reuses the current build until you edit a site input. The dev process reuses the last complete GitHub calendar until UTC midnight.

- `bun check && bun run lint && bun test` checks the source, contribution parser and generated pages.
- To check the production build, stop the dev server first. `bun run build && bun run start` serves a snapshot on the same port.

[site.tsx](site.tsx) renders three gallery views and a standalone page for each project. The gallery fetches a project only when you open it. The player and gallery attach TypeScript controls to HTML rendered with Preact. The build fails if any page needs more than 8 KiB of initial app JavaScript. The first map view is static HTML and an SVG. Preact and the country data load on the first map interaction. After changing the geography or default projection, regenerate the preview with `bun app/components/world-map.tsx`. Edit [projects](app/projects.ts) and put each full-size screenshot in `public/screens/<id>.webp`. Halftone generates the smaller previews.

Vercel serves `dist/` and runs [the contribution endpoint](api/contributions.ts) on Bun. The player uses the last 90 completed UTC days from the build. Once stale it checks the endpoint on page load. Fresh data stays cached until midnight UTC. When GitHub is unavailable the player keeps its existing graph and the endpoint retries on the next request after five minutes.
