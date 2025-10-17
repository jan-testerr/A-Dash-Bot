# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Solana wallet automation service that monitors multiple wallets and automatically transfers excess SOL and USDC balances to a designated main wallet. The service runs continuously, polling wallets at configurable intervals and executing transfers when balances exceed threshold amounts.

## Build and Development Commands

```bash
# Install dependencies
npm install

# Development mode (runs TypeScript directly via ts-node)
npm run dev

# Build for production (compiles to dist/)
npm run build

# Run production build
npm start

# Dry-run mode (simulates transfers without broadcasting)
DRY_RUN=true npm run dev
```

## Architecture

### Core Modules

- **[src/index.ts](src/index.ts)** - Entry point that initializes the monitor, sets up signal handlers (SIGINT, SIGTERM), and handles unhandled rejections/exceptions.

- **[src/config.ts](src/config.ts)** - Environment variable parsing and configuration loading. Handles multiple private key formats (Base58, Base64, JSON arrays) and validates all runtime parameters. Exports `AppConfig` interface and constants like `USDC_MINT_ADDRESS`.

- **[src/monitor.ts](src/monitor.ts)** - Main polling loop (`startMonitor`) that processes each wallet sequentially. For each wallet, it fetches balances and conditionally triggers SOL/USDC transfers. Includes the `SOL_FEE_BUFFER_LAMPORTS` constant (5000 lamports) to ensure sufficient funds remain for transaction fees.

- **[src/solana.ts](src/solana.ts)** - Solana RPC interactions including `fetchWalletSnapshot` (gets SOL balance and USDC token accounts), `sendSolTransfer`, and `sendUsdcTransfer`. Implements retry logic with exponential backoff and handles ATA (Associated Token Account) creation when needed.

- **[src/logger.ts](src/logger.ts)** - Simple leveled logger (debug, info, warn, error) with structured JSON metadata support. Log levels are filtered by weight.

- **[src/utils.ts](src/utils.ts)** - Utility functions: `sleep`, `formatLamports`, and `formatUsdc` for human-readable formatting.

### Key Architectural Patterns

**Sequential Wallet Processing**: The monitor processes wallets one at a time within each polling cycle to avoid RPC rate limits and simplify error handling.

**Balance Calculation**: SOL transfers compute `transferable = balance - (maintainAmount + feeBuffer)` to ensure enough remains for future transactions. USDC transfers subtract only the maintain amount since SPL token transfers don't consume the base wallet's SOL.

**Retry Logic**: Both SOL and USDC transfers retry up to `MAX_RETRIES` times with increasing backoff (`retryBackoffMs * attempt`). Each retry fetches a fresh blockhash to handle expiration.

**ATA Handling**: For USDC transfers, if the destination's Associated Token Account doesn't exist, an instruction to create it is automatically prepended to the transaction.

**Private Key Parsing**: The config module supports multiple formats to accommodate different wallet export styles. The `parseSecretKey` function tries JSON arrays first, then Base58, Base64, and finally hex encoding.

## Configuration

Environment variables are loaded via `dotenv` from `.env`. See [.env.example](.env.example) for all available options. Critical variables:

- `MAIN_WALLET` - Destination public key (required)
- `WALLET_SECRET_KEYS` - Comma or newline-separated private keys in multiple formats (required)
- `SOL_KEEP_AMOUNT` - Minimum SOL to retain in each wallet (default: 0.05)
- `USDC_KEEP_AMOUNT` - Minimum USDC to retain (default: 5)
- `DRY_RUN` - When true, logs intended transfers without broadcasting (default: false)
- `COMMITMENT` - RPC commitment level: processed, confirmed, or finalized (default: confirmed)

The `SOL_KEEP_AMOUNT` should be set generously (e.g., 0.06 SOL) to ensure the fee buffer never depletes the wallet.

## TypeScript Strictness

The [tsconfig.json](tsconfig.json) enables `strict`, `noUncheckedIndexedAccess`, and `exactOptionalPropertyTypes`. All indexed access must be checked for undefined, and optional properties must be explicitly typed as potentially undefined. Maintain these standards in new code.

## Testing

No automated test suite exists yet. Validate changes using dry-run mode:

```bash
DRY_RUN=true LOG_LEVEL=debug npm run dev
```

For new features involving balance calculations, retry logic, or error handling, consider mocking the Solana `Connection` and writing tests under `src/__tests__/`.

## Security Notes

- Never commit `.env` - it contains private keys
- Always test configuration changes with `DRY_RUN=true`
- Set `SOL_KEEP_AMOUNT` high enough to cover transaction fees (minimum 0.06 SOL recommended)
- Validate RPC endpoints are trustworthy before use
- Rotate wallet secrets immediately if exposure is suspected
