# CP1-CP4 verification report

Verified on 1 December 2026 against HEAD
`68c85a9e1cb97c470b4bfd9d1a3f99488cec8639` plus the existing uncommitted
Ticket 1 changes. Node v24.21.0; npm 11.19.0.

The CP1-CP4 sections below preserve the pre-publication checkpoint snapshot;
references to untracked files and pending authorization describe that time.
The Checkpoint 5 verification at the end records the subsequent authorized work.

The repository contained no separate checkpoint rubric or historical execution
logs. The CP labels below map to the requested repository guide, architecture,
characterization evidence and Ticket 1 verification. They do not certify an
unavailable external rubric.

## CP1 - Repository guide and isolated setup

Created [AGENTS.md](../AGENTS.md) from the actual source. It documents the stack,
module map, commands, tests-before-behaviour rule, selected-ticket scope,
protected database, no new dependencies, evidence preservation and no commits.

Installed only the existing package.json dependency graph in:

`C:\Users\top2g\AppData\Local\Temp\shopledger-cp4-b337b4c1433643f99275d5ebf3de325d\app`

Command: `npm install --no-package-lock --ignore-scripts --no-audit --no-fund --cache ../npm-cache`.
The initial sandbox attempt failed with registry `EACCES`; the approved retry
succeeded, adding 68 packages. `npm ls --depth=0` reported `body-parser@1.20.9`
and `express@4.22.3`, satisfying the existing ranges. No dependency declaration
changed. No install ran in the original repository. No package-lock.json was
created in either project; node_modules and the npm cache remain outside the
repository. Lifecycle scripts and npm audit were not run.

## CP2 - Original architecture evidence

Inspected and preserved [the original diagram](shopledger-architecture.png)
without rewriting or regenerating it. Its before/after SHA-256 is:

`1d1cd30430d43ba2ce82bb463a6ccad3e8f8b832087ed26d85ed0e9d642aaeba`

The diagram deliberately retains the pre-fix statement that invoice totals are
computed separately. The current Ticket 1 change makes `lib/invoice.js` call
`lib/pricing.js`; the guide describes that current dependency. The PNG existed
as an untracked file when this verification began and remains untracked.
No original diagram source or historical checkpoint acceptance record was found.

## CP3 - Characterization and regression evidence

The invoice fix, test file and package test-script change already existed when
this task began. No contemporaneous pre-change test output was available.
Therefore **the requirement to prove characterization tests ran before the
existing behaviour change remains unverified**. No test-first history is claimed.

For retrospective evidence only, the temporary copy's invoice module was replaced
with `git show HEAD:lib/invoice.js`. The existing tests were then executed and
the fixed module restored in a `finally` block. The original workspace was not
reverted or edited by this check.

| Retrospective command | Actual result |
| --- | --- |
| `node --test --test-reporter=tap --test-name-pattern=^checkout: tests/invoice.test.js` | 12 passed, 0 failed; exit 0 |
| `node --test --test-reporter=tap` | 16 passed, 12 failed, 28 total; exit 1 |

The first run characterizes the unchanged checkout calculator. The second run
applies the desired Ticket 1 regression expectations to the original invoice
implementation; its failures are expected evidence of the defects, not a passing
characterization of all legacy invoice behaviour. The failing cases include GST
slabs, coupon rules, rate overrides, rounding, stored reconciliation and HTML.
Exact commands, totals and failing test names are retained in
[cp3-retrospective-results.json](cp3-retrospective-results.json).

## CP4 - Ticket 1 verification

`node --test` ran in the original workspace and exited 0: **28 tests passed,
0 failed, 0 skipped, 0 cancelled, 0 todo**. The suite has 12 checkout cases,
12 corresponding invoice cases and four stored-order/report/HTML checks. It
includes a genuine discrepancy case to ensure the reconciliation warning remains.

Started the temporary copy's actual Express application from `server.js` on a
loopback ephemeral port. The successful run used `http://127.0.0.1:65115`, then
closed the server. These were HTTP integration checks, not browser screenshots.
The source, fixtures and tests in the temporary app were confirmed byte-for-byte
equal to the workspace after restoring the retrospective baseline experiment.

Checked the homepage, `/api/orders`, `/api/reports/gst-reconciliation`, each
stored order's `/orders/:id/invoice`, and `/api/pricing/preview`. All eight orders
matched stored subtotal, discount, tax and total against both calculators and
the pricing endpoint. Every invoice HTML contained the expected total and no
reconciliation warning. The reconciliation endpoint returned `totalChecked: 8`,
`mismatchCount: 0`, `totalDelta: 0`, with every row matched.

| Order | Subtotal (INR) | Discount (INR) | GST (INR) | Checkout / invoice total (INR) |
| --- | ---: | ---: | ---: | ---: |
| 1001 | 610.00 | 0.00 | 66.90 | 676.90 |
| 1002 | 1020.00 | 102.00 | 45.90 | 963.90 |
| 1003 | 400.00 | 50.00 | 49.35 | 399.35 |
| 1004 | 2240.00 | 150.00 | 104.50 | 2194.50 |
| 1005 | 1000.00 | 50.00 | 91.96 | 1041.96 |
| 1006 | 1210.00 | 60.50 | 155.61 | 1305.11 |
| 1007 | 1280.00 | 0.00 | 127.00 | 1407.00 |
| 1008 | 500.00 | 0.00 | 90.00 | 590.00 |

Also exercised real checkout `POST /api/orders` responses and subsequent invoice
GETs for five scenarios, using fixed expected monetary values. Persistence was
stubbed into memory and reset to a fresh fixture for each case. All five POSTs
returned 201; preview, saved-in-memory order, invoice figures and invoice HTML
agreed. No disk-backed order creation was performed.

| HTTP checkout case | GST rates | Discount (INR) | GST (INR) | Total (INR) |
| --- | --- | ---: | ---: | ---: |
| Mixed slabs, no coupon | 5%, 12%, 18% | 0.00 | 88.40 | 1128.40 |
| SAVE10 cap | 5% | 150.00 | 104.50 | 2194.50 |
| WELCOME cap | 5% | 100.00 | 219.00 | 4599.00 |
| WHOLESALE15 cap | 5% | 400.00 | 204.00 | 4284.00 |
| FLAT50 across mixed slabs | 12%, 18% | 50.00 | 49.35 | 399.35 |

These verify the repository's configured GST rules, not independent tax-law
compliance. The first HTTP harness attempt incorrectly expected a discount row
for a zero-discount order; that temporary assertion was corrected to check the
row only for positive discounts. No application change was needed. The successful
run's timestamp, returned reconciliation rows, case outcomes and before/after
database hashes are retained in [cp4-http-results.json](cp4-http-results.json).

## Diff, database and delivery checks

Reviewed the full tracked diff, the complete test file and every added document
and evidence file; visually inspected the PNG. The only tracked code changes
relative to HEAD are the existing invoice delegation to checkout pricing and
the package test script (16 insertions, 29 deletions across those two files).
No new behaviour change was made during this verification. No unrelated ticket
module changed. `git diff --check` passed and the staged diff is empty.

The original `data/db.json` SHA-256 was identical before and after verification:

`378042acaef84300a04a1b6ea043a3e279ed0969d76dc1f9deffd91d095ceb49`

The temporary database has the same hash and was also unchanged. Git reports no
database diff. The working file is 11,858 bytes with CRLF versus the HEAD blob's
11,344 bytes with LF; their text is exactly equal after line-ending normalization.
Thus raw bytes are unchanged from the start of this task, while comparison to
the Git blob requires accounting for the existing checkout line endings.

Changes awaiting review are `lib/invoice.js`, `package.json`, `AGENTS.md`,
`tests/invoice.test.js`, the original architecture PNG, this report and the two
JSON evidence files. There are no repository lockfiles, installed dependencies,
temporary harnesses or database modifications. Nothing was staged, committed,
pushed or merged.

## Remaining limitations before Checkpoint 5

- Historical proof of a test-first sequence is missing; retrospective runs cannot
  recover that chronology. CP3 is therefore qualified, not unconditionally complete.
- No separate CP1-CP4 rubric, earlier checkpoint sign-off, diagram source or
  historical test log was available in this repository.
- Browser interaction, visual/print layout and disk persistence were not tested.
  HTTP invoice HTML and in-memory checkout were verified. Temporary scripts and
  raw TAP logs remain outside the repository; the result summaries are retained here.
- Dependencies were resolved from existing version ranges without creating a
  lockfile. No dependency security audit was performed.
- At the end of CP4, Checkpoint 5 and Git publication awaited user authorization.

## Checkpoint 5 - Pre-publication verification

The user subsequently authorized branch creation, an explicit-file commit, push
and a pull request into `main` of their own fork; merging remains prohibited.
Verified `origin` as
`https://github.com/amanatali09918-cmd/shopledger-legacy-workshop.git` and checked
GitHub's authenticated repository metadata. This is the user's fork; its remote
`main` matches the baseline SHA above. Created branch `fix/shop`.

Re-ran `node --test`: 28 passed, 0 failed, 0 skipped, 0 cancelled, 0 todo.
`git diff --check` passed. The stored-order tests again confirmed all eight orders
reconcile with zero mismatches. The database and original architecture image
retain the SHA-256 values recorded above. No new application behaviour changed.
Reviewed the complete source diff, tests, guide and checkpoint evidence.

Issue reference discrepancy: this fork has `has_issues: false`. Authenticated
`GET /repos/amanatali09918-cmd/shopledger-legacy-workshop/issues/1` returned 404,
and the issue/PR listing was empty. Issue #1 could not be verified as Ticket 1.
The PR therefore must explain this discrepancy instead of claiming `Fixes #1`.
No issue, repository visibility or repository settings change was requested.

The commit allowlist is `lib/invoice.js`, `package.json`, `tests/invoice.test.js`,
`AGENTS.md`, `docs/shopledger-architecture.png`, this verification report and its
two JSON evidence attachments. Dependencies, lockfiles, temporary harnesses,
credentials and database changes are excluded. The CP3 history and other testing
limitations documented above still apply.
