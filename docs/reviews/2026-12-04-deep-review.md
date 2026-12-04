# EA-Hub deep review — working notes (2026-12-04)

Base: origin/main 978f949. Severity: H high, M medium, L low. V = verified, U = unverified.

## Security

- S1 [M][V] Adapter queries run with no statement timeout. `asRole` (src/selfhost/server/db.ts:66) switches role with `set_config('role', …, true)`; the roles' `statement_timeout=8s` only applies at login. Checked on Neon: after the switch `statement_timeout` is `0`. A visitor can send slow queries through `/api/selfhost/rest`. Fix in code: set a transaction-local timeout for anon/authenticated.
- S2 [L][V] View `public.archy_feedback_totals` has no `security_invoker`, and anon/authenticated hold SELECT on it. Anyone can read chat feedback counts per reply source/model/language through `/api/selfhost/rest`. Catalog only; needs a DB change (proposal).
- S3 [L][V] `/api/selfhost/rest` casts the body to QuerySpec without shape validation; a malformed spec throws a TypeError inside the compiler and comes back as 503 "Database request failed" with an error log line, instead of 400. Confirmed by a unit test: 12 shapes (no filters, `filters: "x"`, `order: 5`, `table: 123`, a null row…) all gave 503 before the fix. No SQL is built in any of them, so this is wrong status and log noise, not an injection.
- OK: identifiers are regex-checked, quoted and checked against the catalog; values are bound; schema forced to `public`; SECURITY DEFINER functions are not executable by anon/authenticated; RLS is on for every table; public-read tables hold public content only; JWT pinned to HS256 with expiry and live-session check; refresh rotation with reuse detection; sign-in, recovery and confirm are rate limited and fail closed; recovery redirect is same-origin only.

- S4 [L][V] CSP `connect-src` lists `https://api.groq.com`, but only the server calls Groq (ai-settings.functions.ts, recommend.server.ts); the browser never does (src/lib/security-headers.ts:16). Unneeded allowance.
- OK: all ~80 admin server functions call `requireAdmin` on the server (script scan of 111 createServerFn; the two auth-only ones are `getAdminAccess` and `getMyArchySummary`). Cron routes use a constant-time bearer check (live: 401 without it). Live headers: CSP with per-response nonce, HSTS, X-Frame-Options DENY, nosniff. Storage: path sanitised, HMAC-signed URLs, `nosniff` + sandbox CSP, SVG forced to download. AI base URL is an exact host allow-list with redirects refused. `bun audit`: no vulnerabilities in 757 packages. Raw HTML sinks: only Mermaid SVG in the admin tab and three static bootstrap scripts.

## Code quality

Baseline on origin/main 978f949 (before any change of this review): `tsc` passes; `eslint .` reports 32 errors + 48 warnings; vitest 1 failed, 1092 passed, 11 skipped (136 files).

- Q1 [M][V] main fails lint: 32 `prettier/prettier` errors in 8 files (archy-guide.tsx 1, assistant-chat.tsx 2, atlas-puppet.tsx 1, brand-logo.tsx 4, site-header.tsx 3, test/archy-launcher.test.tsx 2, themes/legacy-to-digital/stage.tsx 18, themes/theme-art.ts 1). The CI lint step would fail on every PR once Actions runs again. Safe fix: `eslint --fix` (formatting only).
- Q2 [M][V] main fails one test: "keeps theme text at 12px or larger" (src/test/design-review-fixes.test.ts). Three rules in src/themes/legacy-to-digital/theme.css are under 12px (lines 1296, 1306, 1307: 11px, 10.5px, 10px), added by #33.
- Q3 [L][U] About 40% of the class names in src/styles.css (138 of 338) and 29% in src/studio/studio.css (15 of 51) are not found in any TSX/TS file (heuristic scan, e.g. `about-*`, `assistant-*`, `feature-*`, `.product-card`). Proposal: a dedicated dead-CSS cleanup PR with visual checks; not fixed here.
- The 48 lint warnings are 45 `react-refresh/only-export-components` and 3 `react-hooks/exhaustive-deps` (routes/discover.tsx:159 is a deliberate mount-only restore; themes/e20e-galaxy/stage.tsx:362,374). Not errors.
- OK: 0 `any`, 0 `console.log`, 5 TODO in src.

## Design, colour and consistency

Static:

- D1 [M][V] 362 distinct raw hex colours (812 uses) in 31 CSS files / 24,884 lines. Stage themes owning a palette is expected, but the two newest core layers hard-code one-off values instead of tokens: src/studio/warm-glass.css has 42 hex values in 86 lines (`#272622f5`, `#fff9e8`, `#e7ddca`, `#5c5141`, `#807565`, `#796121`…), src/studio/workspace.css 59 (51 distinct). Proposal: name them as `--ea-*` tokens.
- D2 [L][V] `--glass-edge` and `--glass-shadow` have two incompatible meanings: a colour and an inset shadow in src/styles.css:176-178, a full `1px solid …` border shorthand and a two-part shadow in src/studio/warm-glass.css:17-18. Latent today (`.product-card { border: 1px solid var(--glass-edge) }` at styles.css:774 is not rendered by any component), but any rule that uses the token as a colour inside `[data-surface]` loses its border.
- D3 [L][V] `--ea-accent` is set twice in warm-glass.css with two near-identical values (`#51401b` line 3, `#52401c` line 19).
- D4 [L][V] Shadows in warm-glass.css are heavier than the colour-palette skill's light-mode rule (alpha < 0.08): `0 12px 34px -22px #3529107a` (alpha 0.48, large negative spread) and hover `0 12px 32px #332a1726` (alpha 0.15). Cards do have a 1px edge first, so the rule's order is respected. Taste-level: proposal only.
- D5 [L][V] Two accent systems on one screen: the active stage theme (transformation-board) paints primary buttons and heading underlines with a blue → cyan → violet gradient (`#2456e0, #0b7fb0, #6d3fd8`), while the warm glass layer uses a brown accent (`--ea-accent #52401c`) for selected cards, checks and focus rings, and dark pills (`#272622`) for card actions. The admin console keeps a third hue (green 160). Taste-level: proposal only.

Measured in the browser (local dev server from this worktree, active theme transformation-board, light mode; Arabic RTL and English LTR; widths 375 and ~540px; 27 public routes; script walks every visible text node and composes the real background):

- No horizontal overflow on any route at 375px. One `h1` per page, no skipped heading levels, no unnamed buttons or links, no unlabeled inputs (the `website` field is a correctly hidden honeypot), no image without `alt`. Skip link present and first in tab order.
- Text contrast passes WCAG AA everywhere except A1. Disabled buttons at 50% opacity (3.06:1) are exempt as inactive controls.
- A1 [M][V] Primary gradient button: white text on the middle stop `#0b7fb0` is 4.49:1 (needs 4.5). Seen on /support, /enterprise-services/request, /product/* ("Open the tool"), AR and EN. Source: src/themes/transformation-board/theme.css (4 places). `#0b7cab` gives 4.68:1 with no visible change.
- A2 [M][V] Form helper text under 12px: `<small>` inside `.bx-metrics-preference` renders 11.5px (/request, /compare, /try/*, /enterprise-services/request); `<small>` hints inside the 13px `.request-field` on /enterprise-services/request render 10.4px ("(optional)", "At least 20 characters.").
- A3 [L][V] Stage labels under 12px in the active theme: `.tb-world` 0.72rem (11.5px), `.tb-world-digital` on mobile 0.66rem (10.6px), `.tb-sub` `max(9px, …)` (about 10.5–10.9px at 375px). The 12px guard test only matches `font-size: Npx`, so `rem` and `max(Npx, …)` floors slip through: 27 such values in all stylesheets, 17 of them in transformation-board.
- A4 [L][V] The Archy launcher floats on the right in both directions. In Arabic that is where lines start, so it covers the beginning of form labels and card text while scrolling (seen on /support and the home page). Proposal only: the user has uncommitted launcher work in the main checkout.
- Keyboard focus: every focusable element shows an indicator (42 of 42 on home, 24–37 on the other pages checked), measured with transitions switched off (with them on, the ring colour is read mid-transition and looks white).
- A5 [M][V] On the dark hero and closing panel of /enterprise-services (`.s-enter-hero`, `.s-enter-tail`) the focus ring is the brown accent `#52401c` on `#262521`: 1.54:1, so keyboard focus is invisible on their five links. The journey sub-navigation was checked too: its bar is light, so the brown ring is fine there and is left as it is.
- A6 [L][V] A focused link in the main header gets the same cream pill as the current page, and its ring (currentColor) is dark on the dark header, so "focused" and "current" look the same. Not fixed.
- A7 [L][V] On /enterprise-services and its request form the field focus ring is amber `rgb(229,151,0)` on cream: 2.3:1 (3:1 is the target for a focus indicator). 3px wide, so visible in practice. Not fixed.
- 60-30-10 (judged by eye from screenshots, not sampled of home, /support and /enterprise-services): warm paper canvas about 60–65%, cream glass cards and dark panels about 30%, accent (gradient buttons, underlines, amber) under 10%. The split is healthy; the issue is D5, two accent hues inside that 10%.

## What this review did not cover

- Desktop was checked at 1280×800 in English only; Arabic was checked at 375px and about 540px.
- Only the active stage theme (transformation-board) was seen in the browser. The other 16 themes were checked statically only; the legacy-to-digital size change (Q2) was not seen rendered.
- The admin console was reviewed in code and tests only. Its sign-in page was measured; the inside was not opened in the browser.
- Dark mode does not exist (the site is light-only by design, guarded by a test).
- GitHub Actions is stopped (billing), so the `test` check on these pull requests fails in seconds without running. Every suite was run locally instead, the integration tests against a throwaway PostgreSQL 16 prepared by `scripts/neon/setup.mjs`.

## Outcome (all merged, live on www.e20e.tools)

| Finding                                     | Pull request | Notes                                                                                                                                                                               |
| ------------------------------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1, Q2, A1, A2, A3 (fixed `rem` labels), A5 | #38          | Q1 in 7 of 8 files; see "Still open".                                                                                                                                               |
| S1, S3, S4                                  | #39          | S1's integration assertion ran on a real PostgreSQL before merging.                                                                                                                 |
| Q3 (part)                                   | #40          | Removed CSS rules that can never match.                                                                                                                                             |
| S2                                          | #41          | Migration 0093, applied to production Neon and verified: a visitor gets 403 on the view.                                                                                            |
| D1, D2, D3                                  | #42          | Warm glass colours named as `--ea-*` tokens; the border token renamed `--wg-border`; one `--ea-accent`.                                                                             |
| A3 remainder, A4, A6, A7                    | #43          | Sub-12px floors raised to 12px (one decorative glyph exempt); the 12px guard reads `max()`/`clamp()` floors. Archy docks on the left in Arabic. Header and field focus rings.       |
| D4                                          | #44          | Light-mode shadow alpha under 0.08.                                                                                                                                                 |
| S2 guard                                    | #45          | Tests fail if any public view is left without `security_invoker`, in the migrations or in the live catalog.                                                                         |
| Migration drift                             | #46          | The admin health panel warns when the database is behind the migrations shipped with the release.                                                                                   |
| CSS formatting                              | #47          | Three stylesheets formatted (built CSS byte-identical); a test keeps every stylesheet formatted.                                                                                    |
| Q3 (rest)                                   | #49          | Removed the dead selectors left inside live rules (kept when inside `:not()` or when removing would lower an `:is()` group's specificity); no computed-style change in the browser. |

D5 (two accent systems) was reviewed and kept by decision: no change.

## Still open

- `src/components/archy-guide.tsx`: one `prettier/prettier` lint error, and `src/components/atlas-puppet.css` is skipped by the stylesheet formatting test. Both wait for the uncommitted launcher work in the main checkout. Once it lands, run `eslint --fix` and `prettier --write` on them and remove atlas-puppet.css from `PENDING` in `src/test/css-format.test.ts`.
- GitHub Actions stays stopped until billing is restored, so CI does not run.
- MFA for admin accounts: postponed.
