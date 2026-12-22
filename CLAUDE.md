# CLAUDE.md

## Project

One Bun package. It builds the CLI tool `mr` (Commander.js).

- `src/api/` — internal API layer: typed openapi-fetch client, auth, generated types, hand-written operations. It is not published separately; it ships inside each CLI release.
- `src/commands/`, `src/lib/` — the CLI.

The API spec lives in `public-client-api-v1.yaml` (repo root).

## Commands

- `bun run dev` — run CLI from source
- `bun run build` — build the CLI to `dist/index.js`
- `bun run typecheck` — type-check `src/` (tests excluded)
- `bun run generate-api` — regenerate `src/api/types.ts` from spec
- `bun run test` — run all tests (`src/` and `tests/`)

## Architecture

See [`docs/architecture.md`](docs/architecture.md) for the split between the generated-types layer and the hand-written operations layer.

### `src/api`

- `client.ts` — openapi-fetch client, auth middleware, token refresh, auth file I/O
- `types.ts` — auto-generated from `public-client-api-v1.yaml`
- `operations/` — one `xxxOp` object per endpoint group, with `execute()` and optional `info` text
- `index.ts` — exports used by the commands

### Commands

Commands are organised into areas (e.g. `bank`, `invoices`). Each area has:
- `src/commands/<area>/index.ts` — registers subcommands via `createArea()`
- `src/commands/<area>/<command>.ts` — `setup()` defines options, action function does the work

Every area and subcommand exposes an `info` subcommand — this is the primary user-facing help.
Put usage guidance, required fields, examples, and gotchas in the `info` text, not in external docs.

## API changes

When the spec updates: replace `public-client-api-v1.yaml`, run `bun run generate-api`, update affected commands.
The spec `version` field is not always changed when the spec changes; compare the content. `.github/workflows/check-api-spec.yml` does this weekly and opens an issue.
The spec `required` fields are not always accurate — the API may enforce additional fields at runtime.

## Releasing

A `v*` tag push → GitHub Actions builds CLI binaries for macOS arm64/x64, Linux x64, Windows x64. The API layer ships inside these binaries.

## Known API quirks

- `InvoiceLine`: `amount` is always required, even when `priceEach` × `numberOfUnits` covers it
- `productTypeXid` is always required on invoice lines — `productXid` does not replace it
- VAT codes became listable in spec 1.0.24 via `GET /vatCodes/{companyXid}` (`mr vat-codes list`). The chart of accounts (kontoplan) became listable in spec 1.0.19 via `GET /financeAccounts/{companyXid}` (`mr accounts list`); each account carries a default `vatCode`.
- `Registration` has no `bankPostingXid` field — a suggested registration is not formally linked to a bank posting server-side. The `--from-bank-posting` flag in `mr registrations create` is a client-side convenience: it pre-fills `date`/`description` from the posting and validates that one line's amount matches, but nothing about the posting is sent to the API. Reconciliation happens when a user accepts the registration in Multi-Regnskab.
- `/bankPostings/{companyXid}/{bankAccountXid}` has no "get by id" endpoint — looking up a specific posting means listing a date range and filtering client-side. The server-side default range is "last month", so any client that omits `fromDateIncl`/`toDateIncl` silently caps lookups to the last month. `mr registrations create --from-bank-posting` explicitly sends a one-year window by default; `--posting-from`/`--posting-to` widen it further.
