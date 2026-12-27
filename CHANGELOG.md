# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Deterministic content-invariant evals (`evals/cases/content-invariants.json`
  and `evals/run-content-invariants.mjs`, wired into `npm run eval` and CI).
- ISO dates entered in the date field are rewritten to long-form UK dates
  (`2026-06-01` → `1 June 2026`); invalid and free-text values are left as typed.
- Legacy `execCommand('copy')` fallback when the Clipboard API is unavailable or
  rejected, plus a clear failure message.
- Metadata, canonical link, favicon and `WebApplication` JSON-LD in `index.html`.
- Security headers in `vercel.json`: `Content-Security-Policy`,
  `X-Frame-Options`, `Strict-Transport-Security`, `Permissions-Policy`.
- Print stylesheet improvements: hides the header, hero, form and catalogue and
  prints only the generated letter with page margins.
- Tests for clipboard fallback paths, first-load UI state, mobile nav toggle and
  `vercel.json` headers.
- `SECURITY.md`, `CODE_OF_CONDUCT.md`, `CHANGELOG.md`, pull request template,
  issue templates (`bug_report.yml`, `feature_request.yml`) and
  `.github/dependabot.yml`.

### Fixed

- `src/app.js` was a concatenated bundle importing a parent directory's
  `shared/` modules, so the page and test suite failed to run from a standalone
  clone. Theme and collections helpers now live in `src/theme.js` and
  `src/collections.js`.
- Source guidance cards never rendered on first load (`renderCurrentGuidance`
  only ran on a favourites toggle).
- Search only matched template metadata; it now also searches the letter body,
  so queries like "section 75" or "delay repay" find the right template.
- Cleared form fields rendered gaps such as `Dear ,`; blank values now fall back
  to the template's neutral defaults.
- Copy failures reported success when `navigator.clipboard` was missing; all
  copy actions now share one fallback path.
- Saving favourites crashed when `localStorage` was unavailable.
- Downloading with no template selected produced a broken `.txt` filename; it
  now explains what to do.
- Invalid `LICENSE` file was truncated MIT text; restored the full MIT licence.
- `matchMedia` is optional in `src/theme.js` so the theme init cannot throw.

### Changed

- `scripts/check-static.mjs` now also enforces CSP-safe markup, resolves every
  relative import on disk, checks label/aria/anchor integrity, requires the
  "not legal advice" disclaimer and rejects `innerHTML` writes.
- `npm run check` runs tests, build/static checks and evals in one command.
- CI runs `npm test`, `npm run build` and `npm run eval` with read-only
  permissions.

## [0.1.0] - 2026-09-26

### Added

- Initial eight-template catalogue (refund, chargeback, landlord repair, subject
  access, university adjustment, rail delay, airline assistance, council
  escalation), category filtering, search, favourites, template packs, case
  packs, local action packs and `.txt`/`.md` exports.
