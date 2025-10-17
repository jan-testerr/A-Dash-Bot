import { config as loadEnv } from "dotenv";
import { Keypair, PublicKey, LAMPORTS_PER_SOL } from "@solana/web3.js";
import bs58 from "bs58";

loadEnv();

export const USDC_DECIMALS = 6;
export const USDC_MINT_ADDRESS =
  "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
export const USDC_BASE_UNITS = BigInt(10 ** USDC_DECIMALS);

export type CommitmentLevel = "processed" | "confirmed" | "finalized";
export type MonitoringMode = "polling" | "websocket" | "hybrid" | "dual";

export interface WalletEntry {
  alias: string;
  keypair: Keypair;
}

export interface AppConfig {
  rpcUrl: string;
  rpcBackupUrls: string[];
  mainWallet: PublicKey;
  walletEntries: WalletEntry[];
  pollIntervalMs: number;
  solMaintainLamports: bigint;
  usdcMaintainAmount: bigint;
  autoTransferNfts: boolean;
  dryRun: boolean;
  logLevel: string | undefined;
  logFile: string | undefined;
  maxRetries: number;
  retryBackoffMs: number;
  commitment: CommitmentLevel;
  monitoringMode: MonitoringMode;
  feePercentage: number;
}

function parseBoolean(value: string | undefined, fallback = false): boolean {
  if (value === undefined) {
    return fallback;
  }
  return ["1", "true", "yes", "y", "on"].includes(value.trim().toLowerCase());
}

function parseNumberEnv(
  value: string | undefined,
  fallback: number,
  options?: { min?: number }
): number {
  if (value === undefined) {
    return fallback;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  if (options?.min !== undefined && parsed < options.min) {
    return fallback;
  }
  return parsed;
}

function parseBigintAmount(value: number, decimals: number): bigint {
  const scaled = Math.round(value * 10 ** decimals);
  return BigInt(scaled);
}

function parseSecretKey(raw: string): Uint8Array {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    throw new Error("Encountered empty secret key entry.");
  }

  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    const parsed = JSON.parse(trimmed) as number[];
    return Uint8Array.from(parsed);
  }

  if (/^\d+(,\d+)*$/.test(trimmed)) {
    const parsed = trimmed.split(",").map((token) => Number(token.trim()));
    return Uint8Array.from(parsed);
  }

  try {
    return bs58.decode(trimmed);
  } catch (error) {
    // fall through and try other encodings
  }

  try {
    return Uint8Array.from(Buffer.from(trimmed, "base64"));
  } catch (error) {
    // fall through
  }

  if (/^(0x)?[0-9a-fA-F]+$/.test(trimmed)) {
    const hex = trimmed.startsWith("0x") ? trimmed.slice(2) : trimmed;
    return Uint8Array.from(Buffer.from(hex, "hex"));
  }

  throw new Error("Unsupported secret key format.");
}

function buildKeypair(secretKey: Uint8Array): Keypair {
  if (secretKey.length === 64) {
    return Keypair.fromSecretKey(secretKey);
  }
  if (secretKey.length === 32) {
    return Keypair.fromSeed(secretKey);
  }
  throw new Error(
    `Unsupported secret key length ${secretKey.length}. Expected 32 or 64 bytes.`
  );
}

function parseWalletEntries(raw: string | undefined): WalletEntry[] {
  if (!raw) {
    throw new Error(
      "WALLET_SECRET_KEYS env variable is required (comma or newline separated)."
    );
  }

  const tokens = extractSecretKeyTokens(raw);
  const seen = new Set<string>();
  return tokens.map((token, index) => {
    const secret = parseSecretKey(token);
    const keypair = buildKeypair(secret);
    const pubkey = keypair.publicKey.toBase58();
    if (seen.has(pubkey)) {
      throw new Error(`Duplicate wallet detected for public key ${pubkey}.`);
    }
    seen.add(pubkey);
    return {
      alias: `wallet-${index + 1}`,
      keypair,
    };
  });
}

function extractSecretKeyTokens(raw: string): string[] {
  const trimmed = raw.trim();

  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        if (parsed.every((item) => typeof item === "number")) {
          // Single wallet supplied as JSON numeric array
          return [JSON.stringify(parsed)];
        }
        const normalised = parsed.map((item) => {
          if (typeof item === "string") {
            return item;
          }
          if (Array.isArray(item)) {
            return JSON.stringify(item);
          }
          throw new Error(
            "Unsupported entry type within WALLET_SECRET_KEYS JSON array."
          );
        });
        if (normalised.length > 0) {
          return normalised;
        }
      }
    } catch (error) {
      // swallow error and fall back to delimiter-based parsing
    }
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const tokens = lines
    .flatMap((line) => {
      if (line.startsWith("[") && line.endsWith("]")) {
        return [line];
      }
      return line.split(",");
    })
    .map((token) => token.trim())
    .filter(Boolean);

  if (tokens.length === 0) {
    throw new Error("No secret keys found in WALLET_SECRET_KEYS.");
  }

  return tokens;
}

export function loadConfig(): AppConfig {
  const rpcUrl =
    process.env.RPC_URL?.trim() || "https://solana-rpc.publicnode.com";

  const rpcBackupUrls = (process.env.RPC_BACKUP_URLS?.trim() || "")
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean);

  const mainWalletRaw = process.env.MAIN_WALLET?.trim();
  if (!mainWalletRaw) {
    throw new Error("MAIN_WALLET env variable is required.");
  }

  let mainWallet: PublicKey;
  try {
    mainWallet = new PublicKey(mainWalletRaw);
  } catch (error) {
    throw new Error(`Invalid MAIN_WALLET public key: ${mainWalletRaw}`);
  }

  const walletEntries = parseWalletEntries(process.env.WALLET_SECRET_KEYS);

  const pollIntervalMs = parseNumberEnv(
    process.env.POLL_INTERVAL_MS,
    15000,
    { min: 1000 }
  );
  const solMaintain = parseNumberEnv(
    process.env.SOL_KEEP_AMOUNT,
    parseNumberEnv(process.env.SOL_THRESHOLD ?? "0.05", 0.05, { min: 0 }),
    { min: 0 }
  );
  const usdcMaintain = parseNumberEnv(
    process.env.USDC_KEEP_AMOUNT,
    parseNumberEnv(process.env.USDC_THRESHOLD ?? "5", 5, { min: 0 }),
    { min: 0 }
  );
  const autoTransferNfts = parseBoolean(process.env.AUTO_TRANSFER_NFTS, true);
  const dryRun = parseBoolean(process.env.DRY_RUN, false);
  const logLevel = process.env.LOG_LEVEL;
  const logFile = process.env.LOG_FILE?.trim();
  const maxRetries = parseNumberEnv(process.env.MAX_RETRIES, 3, { min: 1 });
  const retryBackoffMs = parseNumberEnv(
    process.env.RETRY_BACKOFF_MS,
    2000,
    { min: 0 }
  );
  const feePercentage = parseNumberEnv(
    process.env.FEE_PERCENTAGE,
    0.03,
    { min: 0 }
  );

  const commitment = (process.env.COMMITMENT?.trim().toLowerCase() ||
    "confirmed") as CommitmentLevel;
  if (!["processed", "confirmed", "finalized"].includes(commitment)) {
    throw new Error(`Unsupported COMMITMENT value: ${commitment}`);
  }

  const monitoringMode = (process.env.MONITORING_MODE?.trim().toLowerCase() ||
    "dual") as MonitoringMode;
  if (!["polling", "websocket", "hybrid", "dual"].includes(monitoringMode)) {
    throw new Error(`Unsupported MONITORING_MODE value: ${monitoringMode}`);
  }

  const solMaintainLamports = BigInt(
    Math.round(solMaintain * LAMPORTS_PER_SOL)
  );
  const usdcMaintainAmount = parseBigintAmount(usdcMaintain, USDC_DECIMALS);

  return {
    rpcUrl,
    rpcBackupUrls,
    mainWallet,
    walletEntries,
    pollIntervalMs,
    solMaintainLamports,
    usdcMaintainAmount,
    autoTransferNfts,
    dryRun,
    logLevel,
    logFile,
    maxRetries,
    retryBackoffMs,
    commitment,
    monitoringMode,
    feePercentage,
  };
}
