# Repository Guidelines

## Project Structure & Module Organization
TypeScript sources live in `src/`, with modules such as `config.ts` for environment parsing, `monitor.ts` for the sweep loop, `solana.ts` for Solana RPC helpers, and `logger.ts` for transport-agnostic logging. Build artifacts land in `dist/` after `npm run build`. `.env.example` documents the required runtime variables; keep secrets in a local `.env` that is never committed.

## Build, Test, and Development Commands
Run `npm install` once to hydrate dependencies. Use `npm run dev` to execute `src/index.ts` via `ts-node` for rapid iteration. `npm run build` emits CommonJS bundles under `dist/`, and `npm start` runs the compiled monitor. Combine runtime commands with `DRY_RUN=true` to rehearse transfers without broadcasting transactions.

## Coding Style & Naming Conventions
The compiler enforces `strict`, `noUncheckedIndexedAccess`, and `exactOptionalPropertyTypes`; keep new code type-safe and favor explicit return types on exported functions. Follow the existing two-space indentation, camelCase identifiers (e.g., `pollIntervalMs`), and descriptive aliases for wallets. Log metadata keys should remain lowerCamelCase to keep structured logging consistent. Run `npm run build` before raising a PR to catch type regressions.

## Testing Guidelines
An automated harness is not yet configured. When introducing tests, colocate them under `src/__tests__/` and mock Solana RPC interactions to keep runs deterministic. At minimum, exercise new flows with `DRY_RUN=true npm run dev` and document observed outputs. Aim for meaningful coverage around balance calculations, retry backoff, and failure-handling paths.

## Commit & Pull Request Guidelines
With no formal history yet, prefer imperative present-tense commit subjects scoped to a single concern (e.g., `Add retry backoff to SOL transfers`). Reference linked issues or incidents in the body. Pull requests should outline configuration changes, include dry-run summaries when applicable, and flag security-sensitive adjustments (RPC URLs, secret handling) for reviewers.

## Security & Configuration Tips
Never commit `.env` or private keys; rely on `.env.example` for shared defaults. Validate Solana RPC endpoints and keep `SOL_KEEP_AMOUNT` generous enough to absorb fees. For scheduled or hosted deployments, ensure the runtime exports the same environment variables as local development and rotate wallet secrets immediately after any suspected exposure.
