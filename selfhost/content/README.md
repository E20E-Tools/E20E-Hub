# Built-in design and content

A new E20E-Hub installation starts looking like [www.e20e.tools](https://www.e20e.tools): the same
theme, menu, logo, colours, fonts, texts, footer, terms, products and partner pages. On the first
setup of a **new** database, `selfhost/scripts/migrate.mjs` loads this package into PostgreSQL
(`selfhost/scripts/seed-content.mjs`). Nothing here talks to Supabase or any other service.

| File | |
|---|---|
| `content.json` | database rows: `site_settings`, `products`, `affiliates` (`testimonials` empty) |
| `files/library-assets/…` | the images those rows point to (logo, branding, product and partner images) |

- **Only public content.** Everything here is already shown on the public site. No accounts,
  messages, requests, keys or private settings.
- **New databases only.** An existing installation keeps its own content; a database is marked once
  (`selfhost.content_seed`), so later starts never reload it.
- **Images** are served from this folder until an admin uploads a replacement with the same name,
  which is stored in the normal file storage (volume or S3) and takes precedence.
- **Existing installation:** `SEED_CONTENT=force` on one `migrate` run writes this package's site
  settings, products and partner pages over the ones with the same id and adds the others; nothing
  is deleted, accounts and other data stay. Take a backup first.
- **Another installation's content:** Settings → Application health → *Export content* / *Import
  content* moves the same tables and their images as one file (`/api/selfhost/content/export`,
  `/import`, administrators only; see `src/selfhost/server/content-transfer.ts`).
- **Turn it off** with `SEED_CONTENT=false` (Docker Compose, asked by the setup wizard) or
  `content.seed: false` (Helm) to start with the plain default design.
- **Contact e-mail.** Contact-form messages go to `CONTACT_EMAIL` / `content.contactEmail`
  (the setup wizard asks; default: the admin e-mail).

## Keeping it current, checking an installation

- **Refresh:** `node selfhost/scripts/refresh-content.mjs [https://www.e20e.tools]` rebuilds this
  folder from the public pages in a real browser (playwright-core + Chromium); the *Refresh content
  package* workflow runs it every Monday and opens a pull request when the site changed.
- **Compare:** `node selfhost/scripts/compare-sites.mjs http://your-server https://www.e20e.tools`
  checks every page (sitemap + main pages, Arabic and English): title, headings, menu, text,
  images, font and colours, with screenshots and `report.md`. Also as the *Compare sites* workflow
  (Actions → Compare sites → Run workflow).

Source: the public pages of www.e20e.tools on 2026-12-08 (the data each page embeds for the
browser, mapped back to the table columns), with the images they show.
