# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Deterministic content-invariant evals (`evals/cases/content-invariants.json`
  and `evals/run-content-invariants.mjs`, wired into `npm run eval` and CI):
  required statutory wording, disclaimer presence, official source hosts,
  safe export filenames, declared-vs-rendered field coverage and date cases.
- ISO dates entered in the date field are rewritten to long-form UK dates
  (`2026-06-01` → `1 June 2026`); invalid and free-text values are left as typed.
- Legacy `execCommand('copy')` fallback when the Clipboard API is unavailable or
  rejected, plus a clear failure message.
- Live result count ("N of 8 templates shown.") announced via `aria-live`, and
  a `type="search"` field with `aria-describedby`.
- Saved collections can be removed again ("Remove collection"); the helper was
  exported but never wired to the UI.
- Metadata, canonical link, favicon and `WebApplication` JSON-LD in `index.html`;
  `robots.txt` and `sitemap.xml`.
- Security headers in `vercel.json`: `Content-Security-Policy`,
  `X-Frame-Options`, `Strict-Transport-Security`, `Permissions-Policy`.
- Print stylesheet improvements: hides the header, hero, form and catalogue and
  prints only the generated letter with page margins.
- Tests for clipboard fallback paths, first-load UI state, mobile nav toggle,
  bundle selection persistence, downloads, styling invariants and
  `vercel.json` headers.
- `SECURITY.md`, `CODE_OF_CONDUCT.md`, `CHANGELOG.md`, `CONTRIBUTING.md` dev
  setup, `.editorconfig`, pull request template, issue templates
  (`bug_report.yml`, `feature_request.yml`) and `.github/dependabot.yml`.

### Fixed

- `src/app.js` was a concatenated bundle importing a parent directory's
  `shared/` modules, so the page and test suite failed to run from a standalone
  clone. Theme and collections helpers now live in `src/theme.js` and
  `src/collections.js`.
- Mobile header: the mobile grid rule was overridden by a later `display: flex`,
  truncating the brand and squeezing the controls; the theme toggle was also a
  40px dot with `color: transparent` text. Both fixed with a two-row grid and a
  labelled 44px pill.
- Source guidance cards never rendered on first load (`renderCurrentGuidance`
  only ran on a favourites toggle).
- Search only matched template metadata; it now also searches the letter body,
  so queries like "section 75" or "delay repay" find the right template.
- Cleared form fields rendered gaps such as `Dear ,`; blank values now fall back
  to the template's neutral defaults.
- Pack checkbox selections were lost whenever the filter or favourites list
  changed.
- Copy failures reported success when `navigator.clipboard` was missing; all
  copy actions now share one fallback path.
- Saving favourites crashed when `localStorage` was unavailable, and saving with
  no template selected wrote an empty id.
- Downloads: the anchor was never attached to the document (ignored by Firefox)
  and the object URL was revoked before the download could start.
- Downloading with no template selected produced a broken `.txt` filename; it
  now explains what to do.
- `aria-label` on plain `<div>` elements was ignored by assistive tech (no role
  to attach it to); the skip link also did not move focus into `#tool`.
- Invalid `LICENSE` file was truncated MIT text; restored the full MIT licence.
- `matchMedia` is optional in `src/theme.js` so the theme init cannot throw.

### Changed

- `scripts/check-static.mjs` now also enforces CSP-safe markup, resolves every
  relative import on disk, checks label/aria/anchor integrity, requires the
  "not legal advice" disclaimer, rejects `innerHTML` writes and blocks
  `fetch`/XHR/WebSocket calls from the local-only app.
- `npm run check` runs tests, build/static checks and evals in one command.
- CI runs `npm test`, `npm run build` and `npm run eval` with read-only
  permissions.

## [0.1.0] - 2026-09-26

### Added

- Initial eight-template catalogue (refund, chargeback, landlord repair, subject
  access, university adjustment, rail delay, airline assistance, council
  escalation), category filtering, search, favourites, template packs, case
  packs, local action packs and `.txt`/`.md` exports.
