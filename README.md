# Issa Nassar

The portfolio runs on Bun 1.4.5 and Folio. Run `bun install --frozen-lockfile`, then `bun run dev` and open http://127.0.0.1:4385/. Refresh after editing. Set `PORT` to override either server’s port.

- `bun check && bun run lint && bun test` checks the source, contribution parser and generated pages.
- `bun run build && bun run start` serves the production build on http://127.0.0.1:4384/. Restart after rebuilding.

[site.tsx](site.tsx) renders the three pages. Only the contribution player and project gallery hydrate in Preact. The globe loads when Map opens. Edit [projects](app/projects.ts) and put each full-size screenshot in `public/screens/<id>.webp`. Folio generates the smaller previews.

Vercel serves `dist/` and runs [the contribution endpoint](api/contributions.ts) on Bun. The player uses the last 90 completed UTC days from the build. Once stale it checks the endpoint on page load, keeping the original graph if GitHub is unavailable.

The [Folio source](folio) is a Git subtree. To update it, run `git subtree split --prefix=src -b folio-runtime` in the Folio checkout. Then run `git subtree pull --prefix=folio --squash /path/to/folio folio-runtime` here.
