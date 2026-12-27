# Legal Templates UK

Plain-English legal and civic letter templates for common UK problems. The starter catalogue covers refund requests, chargeback or bank complaints, landlord repair notices, subject access requests, university adjustment requests, rail delay compensation, airline assistance complaints, and council complaint escalation.

## Demo

Serve the folder and open `index.html` (ES modules do not load from `file://`):

```sh
python3 -m http.server 8000   # http://localhost:8000/
```

This repository is intentionally no-backend and keeps user data local to the browser. Template text is rendered by local JavaScript only; there is no tracking, account, API call, database, or form submission.

## Catalogue

- Refund request: Consumer Rights Act 2015 remedy wording.
- Chargeback or bank complaint: card dispute, chargeback, Section 75, and Financial Ombudsman escalation prompts.
- Landlord repair notice: disrepair report, inspection request, evidence list, and access wording.
- Subject access request: UK GDPR personal-data request wording.
- University adjustment request: disability adjustment request for teaching, exams, placements, or student services.
- Rail delay compensation: Delay Repay, Passenger Charter, and National Rail Conditions of Travel prompts.
- Airline assistance complaint: accessibility and special-assistance complaint wording.
- Council escalation: formal complaint escalation and Local Government and Social Care Ombudsman prompt.

The browser UI includes category filtering, text search across template metadata, dynamic catalogue cards, local copy support, `.txt` downloads with safe generated filenames, browser-local favourite templates, favourites-first ordering, Markdown downloads for templates, and copyable local action packs with evidence, safety, next-step, and escalation prompts. The eight starter templates remain the baseline catalogue.

## Source checks

Starter wording is informed by public guidance from GOV.UK, the Information Commissioner's Office, National Rail, the Office of Rail and Road, the UK Civil Aviation Authority, the Financial Ombudsman Service, and Shelter England. Contributors should prefer official or specialist public-interest sources, and should record any deadline or territory limits in the template safety note.

## Checks

```sh
npm test        # unit + DOM-stub tests (node --test)
npm run build   # bundle verification and static checks
npm run eval    # deterministic content-invariant evals (offline)
npm run check   # all of the above
npm run test:browser  # real Chromium regression suite (Node 22+ and Chromium required)
```

The evals in `evals/` assert the catalogue's invariants without network or LLM
calls: required statutory wording per template, the presence of a safety note
and the shared "not legal advice" notice, official https sources, safe export
filenames, and date-formatting cases.

## Security and privacy

- No backend, no analytics, no third-party requests. `vercel.json` sets
  `Content-Security-Policy: default-src 'self'; connect-src 'none'` plus
  `X-Frame-Options`, `HSTS` and `Permissions-Policy`.
- Template text and user facts are injected with `textContent` only; the static
  check fails the build if `innerHTML` or an inline event handler appears.
- Vulnerability reports: see [SECURITY.md](SECURITY.md).

## Open-source basics

- Code: MIT licence
- Content/templates: use with attribution under CC BY 4.0 where marked
- Accessibility target: WCAG 2.2 AA
- Contributions: start with issues labelled `good first issue`

## Safety note

This project provides information and drafting support, not legal advice. Users should check deadlines, local rules, complaint routes, appeal windows, limitation periods, and professional advice where needed. Avoid putting full account numbers, medical records, or other unnecessary sensitive detail in shared examples.

Browser tests use a local-only HTTP server and a temporary Chromium profile. Set `CHROME` to the browser executable if it is not named `chromium`. The tests exercise downloads and do not publish the site. Pack selections remain included when filters hide them, and the selection count reports the total.
