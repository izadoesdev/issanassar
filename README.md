# Issa Nassar

The portfolio runs on Bun 1.4.5 and Folio. Run `bun install --frozen-lockfile`, then `bun run dev` and open http://127.0.0.1:4385/. Refresh after editing. Set `PORT` to override either server’s port.

- `bun check && bun run lint && bun test` checks the source, contribution parser and generated pages.
- `bun run build && bun run start` serves the production build on http://127.0.0.1:4384/. Restart after rebuilding.

[site.tsx](site.tsx) renders the three pages. The player and gallery attach TypeScript controls to HTML rendered with Preact. The build fails if any page needs more than 8 KiB of initial app JavaScript. Preact and the globe load in the browser when Map opens. Edit [projects](app/projects.ts) and put each full-size screenshot in `public/screens/<id>.webp`. Folio generates the smaller previews.

Vercel serves `dist/` and runs [the contribution endpoint](api/contributions.ts) on Bun. The player uses the last 90 completed UTC days from the build. Once stale it checks the endpoint on page load. Fresh data stays cached until midnight UTC. When GitHub is unavailable the player keeps its existing graph and the endpoint retries on the next request after five minutes.

The [Folio source](folio) is a Git subtree. To update it, run `git subtree split --prefix=src -b folio-runtime` in the Folio checkout. Then run `git subtree pull --prefix=folio --squash /path/to/folio folio-runtime` here.
