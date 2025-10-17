# Repository Guidelines

## Project Structure & Module Organization
Keep TypeScript sources under `src/`. Core modules include `config.ts` for environment parsing, `monitor.ts` for the sweep loop, `solana.ts` for RPC helpers, and `logger.ts` for transport-agnostic logging. Build artifacts land in `dist/` after `npm run build`. Provide sample environment values in `.env.example`; never check in your local `.env`. Place new tests in `src/__tests__/` and mock Solana RPC responses to keep runs deterministic.

## Build, Test, and Development Commands
Run `npm install` once to hydrate dependencies. Use `npm run dev` (optionally prefixed with `DRY_RUN=true`) to execute `src/index.ts` via `ts-node` for fast feedback. Ship-ready bundles come from `npm run build`, which emits CommonJS output into `dist/`. Start the compiled monitor with `npm start`, again combinable with `DRY_RUN=true` to rehearse transfers without broadcasting.

## Coding Style & Naming Conventions
The compiler runs with `strict`, `noUncheckedIndexedAccess`, and `exactOptionalPropertyTypes`; keep additions type-safe and prefer explicit return types for exported functions. Follow two-space indentation throughout the codebase, camelCase identifiers (e.g., `pollIntervalMs`), and descriptive wallet aliases. Structured log metadata keys should stay in lowerCamelCase to keep transports consistent.

## Testing Guidelines
No harness ships yet, so create targeted tests under `src/__tests__/`. When adding coverage, mock Solana RPC calls and focus on balance calculations, retry backoff, and failure-handling paths. Execute any new suites with `npm run dev` under `DRY_RUN=true` and capture observed outputs for reviewers.

## Commit & Pull Request Guidelines
Format commit subjects in imperative present tense scoped to a single concern, such as `Add retry backoff to SOL transfers`. Reference linked incidents or tickets in the body when relevant. Pull requests should describe configuration changes, include dry-run summaries when applicable, and highlight security-sensitive updates (RPC URLs, secret handling) so reviewers can respond quickly.

## Security & Configuration Tips
Never commit secrets—`.env` stays local and `.env.example` documents shared defaults. Validate Solana RPC endpoints before use and keep `SOL_KEEP_AMOUNT` generous enough to absorb network fees. For deployments, ensure the environment exports the same variables used in local development and rotate wallet keys immediately after any suspected exposure.
