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

const SOL_FEE_BUFFER_LAMPORTS = 5_000n;

interface SubscriptionState {
  subscriptionId: number;
  walletEntry: WalletEntry;
}

async function processWalletImmediate(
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

  logger.debug(`Balance change detected for ${alias}.`, {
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

  logger.info("🚨 IMMEDIATE SOL transfer triggered.", {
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

  logger.info("🚨 IMMEDIATE USDC transfer triggered.", {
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

export async function startWebSocketMonitor(
  config: AppConfig,
  logger: Logger,
  abortSignal?: AbortSignal
): Promise<void> {
  const connection = createConnection(config.rpcUrl, config.commitment);
  const subscriptions: SubscriptionState[] = [];

  logger.info("🔴 REAL-TIME WebSocket monitor started (HIGH-SECURITY MODE).", {
    rpcUrl: config.rpcUrl,
    mainWallet: config.mainWallet.toBase58(),
    dryRun: config.dryRun,
    walletCount: config.walletEntries.length,
  });

  // Subscribe to each wallet for real-time account changes
  for (const walletEntry of config.walletEntries) {
    try {
      const subscriptionId = connection.onAccountChange(
        walletEntry.keypair.publicKey,
        async (accountInfo, context) => {
          logger.debug("Account change notification received.", {
            wallet: walletEntry.alias,
            slot: context.slot,
          });

          // Process immediately when balance changes
          try {
            await processWalletImmediate(
              connection,
              walletEntry,
              config,
              logger
            );
          } catch (error) {
            logger.error("Failed processing real-time wallet update.", {
              wallet: walletEntry.alias,
              error: error instanceof Error ? error.message : String(error),
            });
          }
        },
        config.commitment
      );

      subscriptions.push({ subscriptionId, walletEntry });

      logger.info("Subscribed to real-time updates.", {
        wallet: walletEntry.alias,
        publicKey: walletEntry.keypair.publicKey.toBase58(),
        subscriptionId,
      });

      // Do an immediate initial sweep on startup
      try {
        await processWalletImmediate(connection, walletEntry, config, logger);
      } catch (error) {
        logger.error("Failed initial sweep.", {
          wallet: walletEntry.alias,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    } catch (error) {
      logger.error("Failed to subscribe to wallet.", {
        wallet: walletEntry.alias,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  // Keep the monitor running
  while (!abortSignal?.aborted) {
    await sleep(1000);
  }

  // Cleanup subscriptions on shutdown
  logger.info("Shutting down WebSocket monitor...");
  for (const sub of subscriptions) {
    try {
      await connection.removeAccountChangeListener(sub.subscriptionId);
      logger.info("Unsubscribed from wallet.", {
        wallet: sub.walletEntry.alias,
        subscriptionId: sub.subscriptionId,
      });
    } catch (error) {
      logger.error("Failed to unsubscribe.", {
        subscriptionId: sub.subscriptionId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  logger.info("WebSocket monitor stopped.");
}
