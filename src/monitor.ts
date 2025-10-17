import { Connection, Keypair, PublicKey } from "@solana/web3.js";

import { AppConfig, WalletEntry } from "./config";
import { Logger } from "./logger";
import {
  createConnection,
  fetchWalletSnapshot,
  sendSolTransfer,
  sendUsdcTransfer,
} from "./solana";
import { formatLamports, formatUsdc, sleep } from "./utils";
import { sweepNFTs } from "./nft-transfer";

const SOL_FEE_BUFFER_LAMPORTS = 5_000n;

async function processWallet(
  connection: Connection,
  walletEntry: WalletEntry,
  config: AppConfig,
  logger: Logger
): Promise<void> {
  const { keypair, alias } = walletEntry;
  const snapshot = await fetchWalletSnapshot(
    connection,
    keypair.publicKey,
    config.commitment
  );

  logger.debug(`Snapshot captured for ${alias}.`, {
    publicKey: keypair.publicKey.toBase58(),
    solLamports: snapshot.solLamports.toString(),
    usdcAmount: snapshot.usdcAmount.toString(),
  });

  await maybeSendSol(connection, keypair, snapshot.solLamports, config, logger);
  await maybeSendUsdc(
    connection,
    keypair,
    snapshot.usdcAmount,
    snapshot.usdcSourceAta,
    config,
    logger
  );

  // Sweep NFTs if enabled
  if (config.autoTransferNfts) {
    await sweepNFTs(
      connection,
      keypair,
      config.mainWallet,
      config,
      logger
    );
  }
}

async function maybeSendSol(
  connection: Connection,
  keypair: Keypair,
  solLamports: bigint,
  config: AppConfig,
  logger: Logger
): Promise<void> {
  const minimumRequired =
    config.solMaintainLamports + SOL_FEE_BUFFER_LAMPORTS;

  if (solLamports <= minimumRequired) {
    return;
  }

  const transferable = solLamports - minimumRequired;
  if (transferable <= 0n) {
    return;
  }

  logger.info("Preparing SOL transfer.", {
    from: keypair.publicKey.toBase58(),
    to: config.mainWallet.toBase58(),
    amountSol: formatLamports(transferable).toFixed(9),
  });

  try {
    await sendSolTransfer(
      connection,
      keypair,
      config.mainWallet,
      transferable,
      config,
      logger
    );
  } catch (error) {
    logger.error("SOL transfer failed.", {
      from: keypair.publicKey.toBase58(),
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

async function maybeSendUsdc(
  connection: Connection,
  keypair: Keypair,
  usdcAmount: bigint,
  sourceAta: PublicKey | null,
  config: AppConfig,
  logger: Logger
): Promise<void> {
  if (usdcAmount <= config.usdcMaintainAmount) {
    return;
  }
  if (!sourceAta) {
    logger.warn("USDC balance detected but no source ATA found.", {
      owner: keypair.publicKey.toBase58(),
    });
    return;
  }

  const transferable = usdcAmount - config.usdcMaintainAmount;
  if (transferable <= 0n) {
    return;
  }

  logger.info("Preparing USDC transfer.", {
    from: keypair.publicKey.toBase58(),
    to: config.mainWallet.toBase58(),
    amountUsdc: formatUsdc(transferable).toFixed(6),
  });

  try {
    await sendUsdcTransfer(
      connection,
      keypair,
      sourceAta,
      config.mainWallet,
      transferable,
      config,
      logger
    );
  } catch (error) {
    logger.error("USDC transfer failed.", {
      from: keypair.publicKey.toBase58(),
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

export async function startMonitor(
  config: AppConfig,
  logger: Logger,
  abortSignal?: AbortSignal
): Promise<void> {
  const connection = createConnection(config.rpcUrl, config.commitment);

  logger.info("Monitor started.", {
    rpcUrl: config.rpcUrl,
    mainWallet: config.mainWallet.toBase58(),
    dryRun: config.dryRun,
    pollIntervalMs: config.pollIntervalMs,
    walletCount: config.walletEntries.length,
  });

  while (!abortSignal?.aborted) {
    const cycleStarted = Date.now();
    for (const walletEntry of config.walletEntries) {
      if (abortSignal?.aborted) {
        break;
      }
      try {
        await processWallet(connection, walletEntry, config, logger);
      } catch (error) {
        logger.error("Failed processing wallet.", {
          wallet: walletEntry.keypair.publicKey.toBase58(),
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }

    const elapsed = Date.now() - cycleStarted;
    const remaining = config.pollIntervalMs - elapsed;
    if (remaining > 0) {
      await sleep(remaining);
    }
  }

  logger.info("Monitor stopped.");
}
