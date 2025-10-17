# Autosend to Main Wallet

**High-security** automation service that monitors Solana wallets in **real-time** and immediately forwards excess SOL and USDC balances to a designated main wallet before hackers can steal them.

## Features

### 🔴 Real-Time Security Features
- **WebSocket monitoring** for instant detection of incoming funds (no polling delay)
- **Hybrid mode** combines WebSocket + polling fallback for maximum reliability
- **Immediate sweeping** - funds are moved within seconds of arrival
- **Multi-RPC support** with automatic failover to backup endpoints

### Core Functionality
- Supports any number of wallets (private keys supplied through environment variables)
- Sends SOL above a configurable keep amount (leaves headroom for future fees)
- Sends USDC above a configurable keep amount
- Optional dry-run mode for verification without broadcasting
- Simple logging with adjustable verbosity and optional file output
- Includes SolScan transaction links for easy blockchain verification

## Prerequisites

- Node.js 18+
- Access to the Solana private keys you wish to monitor (Base58/Base64/Phantom JSON exports supported)
- A `.env` file populated from `.env.example`

## Setup

```bash
npm install
cp .env.example .env
# populate .env with your RPC URL, destination wallet, and private keys
```

### Environment variables

| Variable | Description | Default |
| --- | --- | --- |
| `RPC_URL` | Solana RPC endpoint | `https://solana-rpc.publicnode.com` |
| `RPC_BACKUP_URLS` | Comma-separated backup RPC endpoints for failover | (none) |
| `MAIN_WALLET` | Destination wallet public key | **required** |
| `WALLET_SECRET_KEYS` | Comma or newline separated private keys. Supports Base58/Base64 strings, or JSON arrays of 64 integers. Wrap multi-line values in quotes. | **required** |
| `SOL_KEEP_AMOUNT` | Amount of SOL (in SOL units) to leave in each wallet after sweeping. Set this slightly above the desired reserve to account for fees. | `0.05` |
| `USDC_KEEP_AMOUNT` | Amount of USDC to retain. | `5` |
| `MONITORING_MODE` | `hybrid` (recommended for security), `websocket` (fastest), or `polling` (traditional) | `hybrid` |
| `POLL_INTERVAL_MS` | Poll interval in milliseconds (used in polling/hybrid modes). | `15000` |
| `DRY_RUN` | `true` to log intended transfers without sending. | `false` |
| `LOG_LEVEL` | `debug`, `info`, `warn`, or `error`. | `info` |
| `LOG_FILE` | Path to log file for persistent logging. Logs are appended with timestamps. Leave empty to disable file logging. | (disabled) |
| `MAX_RETRIES` | Transaction retry attempts before giving up. | `3` |
| `RETRY_BACKOFF_MS` | Base backoff (ms) between retries. | `2000` |
| `COMMITMENT` | RPC commitment level (`processed`, `confirmed`, `finalized`). | `confirmed` |

For multiple keys, either separate them with commas:

```
WALLET_SECRET_KEYS=key1,key2,key3
```

or wrap the value in quotes and use new lines:

```
WALLET_SECRET_KEYS="key1
key2
[1,2,3,...,64]"
```

Each JSON array should stay on a single line to avoid quoting issues.

## Running

### Dry run

Use dry-run mode first to validate configuration:

```bash
DRY_RUN=true npm run dev
```

This prints intended transfers without submitting transactions.

### Live mode

```bash
npm run build
npm start
```

You can also use `npm run dev` to execute the TypeScript directly during development.

### Windows Task Scheduler / Services

Create a scheduled task or service that runs `npm start` (after building) or `npm run dev` if you prefer just-in-time compilation. Ensure the environment variables are available to the task (either through the `.env` file in the project directory or system environment variables).

## Monitoring Modes

### Hybrid Mode (RECOMMENDED for Security)
- **Best for:** Fighting hackers - maximum speed with reliability
- Uses WebSocket for instant detection + **3-second polling fallback**
- If WebSocket drops or misses anything, polling catches it within 3 seconds
- Sweeps funds within 1-3 seconds of arrival (depending on detection method)

```bash
MONITORING_MODE=hybrid
```

### WebSocket Mode
- **Best for:** Absolute fastest response time
- Real-time notifications only (no polling fallback)
- Lowest latency, but no safety net if connection drops

```bash
MONITORING_MODE=websocket
```

### Polling Mode
- **Best for:** Maximum reliability, less time-sensitive scenarios
- Traditional periodic checks every N milliseconds
- Slower than WebSocket but very stable

```bash
MONITORING_MODE=polling
POLL_INTERVAL_MS=15000
```

## Safety Notes

- Keep `.env` out of version control. It contains private keys.
- **For security against hackers**: Use `MONITORING_MODE=hybrid` (default)
- Set up backup RPC endpoints in `RPC_BACKUP_URLS` for redundancy
- Ensure your RPC endpoint is trustworthy and rate-limits are respected.
- Use `DRY_RUN=true` whenever you change configuration to avoid unintended transfers.
- Consider supplying a generous `SOL_KEEP_AMOUNT` (e.g. 0.06 SOL) so that transaction fees do not drain the wallet.

## Development

```bash
npm run dev    # watch-style execution
npm run build  # compile TypeScript to dist/
```

Pull requests and customizations should include unit tests for any deterministic logic. Mocking the Solana connection is recommended for tests.
