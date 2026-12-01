# ShopLedger workshop guide

## Actual stack

ShopLedger 0.8.4 is a Node.js CommonJS application using Express `^4.17.1`
and body-parser `^1.19.0` (the only declared dependencies). The frontend is
plain HTML, CSS and browser JavaScript with XMLHttpRequest; there is no build
step or frontend framework. Persistence is synchronous JSON file I/O through
`lib/store.js`, not a database server. Tests use built-in `node:test` and
`node:assert/strict`. Verification environment: Node v24.21.0, npm 11.19.0;
package.json does not declare an engines requirement.

## Module map

| Path | Responsibility |
| --- | --- |
| `server.js` | Express setup, JSON parser, static files, `/api` routers and printable invoice route |
| `config.js` | Port, shop details, configured GST slabs, coupons, inventory defaults and admin key |
| `public/index.html`, `public/css/style.css`, `public/js/app.js` | POS, order register, khata, inventory and reconciliation UI |
| `routes/products.js` | Product catalog and active coupons |
| `routes/orders.js` | Order reads, checkout creation, cancellation; coordinates inventory, pricing and khata |
| `routes/customers.js` | Customer listing and settlement |
| `routes/reports.js` | Dashboard, GST reconciliation, cart pricing preview and admin export |
| `lib/pricing.js` | Checkout subtotal, proportional coupon allocation, per-line GST and rounded totals |
| `lib/tax.js` | Explicit GST overrides, HSN lookup, fallback and CGST/SGST split |
| `lib/coupons.js` | Code normalization, validity, minimum spend and discount caps |
| `lib/invoice.js` | Invoice figures and printable HTML; Ticket 1 delegates figures to pricing |
| `lib/reports.js` | Dashboard aggregates and stored-order/invoice reconciliation |
| `lib/orders.js` | Order creation, retrieval, filtering and cancellation |
| `lib/inventory.js` | Sellable stock, checks, reservation, release and inventory summary |
| `lib/ledger.js` | Khata customers, credit charges, reversals and settlements |
| `lib/dates.js` | Display dates, filtering keys and fiscal year helpers |
| `lib/store.js` | Reads/writes `data/db.json` and appends audit entries |
| `data/db.json` | Stored products, eight orders, customers, settlements, audit and ID counters |
| `tests/invoice.test.js` | 28 checkout/invoice, reconciliation and rendered-invoice assertions |
| `docs/shopledger-architecture.png` | Original CP2 architecture evidence, showing the pre-fix independent invoice calculation |

## Commands

- `node --test`: discover and run all tests; no dependency installation needed for the current suite.
- `npm test`: run `node --test tests/invoice.test.js` through the package script.
- In an isolated temporary project copy only:
  `npm install --no-package-lock --ignore-scripts --no-audit --no-fund --cache ../npm-cache`.
  Install only existing package.json dependencies and their transitive requirements.
  Request environment approval if installation is blocked; do not add packages.
- In that temporary copy, `npm start` or `node server.js` starts the application
  on port 3000 by default. PowerShell `$env:PORT = '3100'` selects another port.
- Read-only checks: `GET /api/orders`, `GET /api/reports/gst-reconciliation`,
  `GET /orders/:id/invoice`. `POST /api/pricing/preview` computes totals without writes.
- `git diff --check`, `git diff HEAD`, and
  `git status --short --untracked-files=all`: review changes, including untracked evidence.
- `Get-FileHash data/db.json -Algorithm SHA256`: verify the protected fixture before
  and after tests; compare its bytes with `git show HEAD:data/db.json` as well.

## Workshop rules

1. Write characterization tests before changing behaviour. Record the actual
   baseline command, revision, output and result. A retrospective baseline rerun
   is useful evidence but does not prove tests preceded an existing fix.
2. Change only modules related to the selected ticket. Ticket 1 concerns invoice
   agreement with checkout: GST slabs, coupon caps, rounding and reconciliation.
   Do not fix inventory, cancellation, khata or date-filter tickets incidentally.
3. Tests must never modify `data/db.json`. Use in-memory fixtures/clones and pure
   calculations. HTTP checks must use read-only routes or pricing preview. Stub
   persistence into memory before any checkout POST used for verification, even
   in a temporary application. Never point test writes at the original database.
4. Add no new dependencies. Keep installation, caches and application verification
   in an isolated temporary copy outside the repository.
5. Preserve the original CP2 diagram unchanged as historical checkpoint evidence;
   explain its pre-fix state in text instead of replacing it.
6. Record actual CP1-CP4 results and missing evidence honestly. Do not invent
   characterization runs, browser checks or checkpoint completion.
7. Review the complete diff and untracked files, run `node --test`, and verify the
   original database is unchanged before Checkpoint 5.
8. Never commit package-lock.json, node_modules, temporary files or modified
   database data. Do not stage, commit, push or merge without user authorization.
