# Contributing

Thanks for helping make public-service tools easier to use.

## Good contributions

- Improve plain-English copy.
- Add tested templates or directory entries with official sources.
- Fix accessibility issues with keyboard, screen reader, colour contrast, or layout.
- Keep tools no-backend unless a separate privacy review is opened.
- Add a safety note for every template, especially where deadlines, territory, contract terms, or eligibility rules matter.
- Avoid example data that includes real addresses, full bank details, medical records, or live case references.

## Dev setup

There is nothing to install: the site is dependency-free and runs as ES modules.
Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000
# then open http://localhost:8000/
```

Node 20 or newer is required for the tests and build checks.

## Commands

```sh
npm test        # node --test
npm run build   # bundle verification + static checks
npm run eval    # deterministic content-invariant evals
npm run check   # all three, in order — use this before pushing
```

## Adding a template

1. Add the entry to `templateCatalogue` in `src/templates.js` (`title`,
   `category`, `summary`, `fields`, `safety`, `render`).
2. Add a `localActionRules` entry with evidence, safety, next steps and
   escalation notes.
3. Add test coverage in `test/templates.test.js` and an eval entry in
   `evals/cases/content-invariants.json`.
4. Link an official source in `currentGuidance` if the template relies on a
   deadline or statutory route.

Template text is rendered with `textContent` only — never build HTML strings from
user facts. The CSP in `vercel.json` blocks inline scripts and styles.

## Pull request checklist

- [ ] Run `npm run check`.
- [ ] Check keyboard-only navigation.
- [ ] Avoid collecting personal data.
- [ ] Include or update tests for every new template, catalogue field, or generated-letter section.
