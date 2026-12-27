# Security policy

## Reporting a vulnerability

Please report security issues **privately** using GitHub's private vulnerability
reporting on this repository (Security → Report a vulnerability). Do not open a
public issue for anything that could be exploited before it is fixed.

Include:

- what the issue is and where (file, line, or URL);
- the steps to reproduce it;
- the impact you believe it has;
- any suggested fix.

You can expect an acknowledgement within 5 working days. This is a small,
volunteer-maintained project, so please allow up to 30 days for a fix before any
public disclosure.

## Scope

In scope:

- Cross-site scripting or HTML injection in `index.html`, `src/app.js` or
  `src/templates.js` (template text must be rendered as text, never as HTML).
- Leakage of user-entered facts outside the browser. The tool is deliberately
  no-backend: it must not send template content, favourites or collections
  anywhere, and `connect-src` in `vercel.json` is pinned to `'none'`.
- Weak or bypassable security headers in `vercel.json`.
- Path traversal or filename injection in generated download filenames.
- Supply-chain issues in the build/test scripts (`scripts/`, `evals/`).

Out of scope:

- The accuracy or completeness of the legal templates themselves. Those are
  drafting aids, not legal advice — please open a normal issue with a source.
- Findings that require an attacker to already control the user's browser,
  extensions, or `localStorage`.
- Missing headers on `*.vercel.app` preview deployments that are not controlled
  by this repository's `vercel.json`.

## Supported versions

Only the `main` branch (the deployed site) is supported.
