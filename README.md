# Provider Sync API

A small TypeScript/Express service used for an AI-assisted integrations engineering interview. It pulls retirement account data from a deterministic mock provider API and returns normalized account data.

The provider is a fixture hosted by this app. It does not contact a real financial institution and requires no secrets or external services.

## Prerequisites

- Node.js 20 or newer
- pnpm 11

If `pnpm` isn't available after installing Node, install the version pinned by this project with npm:

```bash
npm install --global pnpm@11.19.0
pnpm --version
```

Or, with Node's bundled Corepack:

```bash
corepack enable
pnpm --version
```

## Setup

```bash
pnpm install
pnpm test
pnpm dev
```

The app listens at `http://localhost:3000` by default.

Useful commands:

```bash
pnpm build         # strict TypeScript compilation
pnpm test          # run the test suite once
pnpm test:watch    # run tests while editing
pnpm format        # format source and documentation
pnpm check         # formatting, compilation, and tests
```

## API

### `GET /health`

Returns `{ "status": "ok" }`.

### `POST /sync`

Syncs accounts from the provider fixture and stores them for retrieval.

```bash
curl --request POST http://localhost:3000/sync \
  --header 'content-type: application/json' \
  --data '{"apiKey":"use-ai-well-integrations"}'
```

An invalid `apiKey` returns `401`. A provider outage returns `503`.

### `GET /accounts`

Returns the accounts from the most recent sync.

## Architecture

- `src/provider/mockProvider.ts` is the deterministic provider API. It contains several scenarios used by the exercise, selected via a `scenario` query param.
- `src/client/providerClient.ts` owns calling the provider and assembling results.
- `src/client/normalization.ts` converts provider strings into the domain contract.
- `src/domain` contains the standardized account shape and error types.
- `src/app.ts` exposes the sync operation over HTTP.
- `test/candidate.acceptance.test.ts` contains initially skipped end-to-end acceptance scenarios for the interview tasks.

The starter implementation intentionally supports only a single, unpaginated provider page with generic error handling. All unskipped tests should pass before you begin.

## Using AI in this interview

You are expected to use an AI coding tool while the interviewers observe. Treat it as a collaborator, not an oracle: give it relevant context, inspect its changes, test its claims, and keep ownership of technical decisions. You may use any normal capabilities of your chosen tool.

Do not place real credentials, customer data, or Capitalize proprietary code into prompts. Everything needed for this exercise is already in this repository.

## Interview Tasks

Start by running the baseline tests and exploring the provider fixture. Then remove `.skip` from `test/candidate.acceptance.test.ts`.

### Task 1: Filter synced accounts by type

**Current behavior:** `GET /accounts` returns every account from the most recent sync.

**Your task:** Add support for `GET /accounts?accountType=401K`.

Requirements:

- `accountType` must match one of the existing `AccountType` values.
- When no synced account matches, return an empty list, not an error.
- Unfiltered listing must keep working.

This task should be small: route parameter handling and a few focused tests.

### Task 2: Handle pagination, duplicates, and provider outages

**Current behavior:** `syncProvider` only fetches the first page from the provider and treats every non-auth failure the same way, as a generic error.

The provider has started paginating its results, and the same account can appear on more than one page. It can also report that it has no accounts at all, or that it's temporarily unavailable — these outcomes must not all look the same.

Update `syncProvider` so that it:

- Loads all available provider pages.
- Returns every unique account once, using `idempotencyKey` for deduplication.
- Preserves provider order.
- Succeeds with an empty list when the provider genuinely has no accounts.
- Throws a specific, actionable `ProviderUnavailableError` when the provider reports an outage, instead of a generic error.
- Continues to produce the existing normalized account shape.

Add focused tests for any helpers or edge cases you introduce. Do not change the provider fixture to make this easier.

You may refactor the starter code. Be prepared to explain significant choices, what you asked AI to do, what you verified yourself, and what you would improve with more time.
