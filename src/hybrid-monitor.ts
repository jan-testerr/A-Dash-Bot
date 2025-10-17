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
  logger: Logger,
  source: "websocket" | "polling"
): Promise<void> {
  const { keypair, alias } = walletEntry;
  const snapshot = await fetchWalletSnapshot(
    connection,
    keypair.publicKey,
    config.commitment
  );

  logger.debug(`[${source.toUpperCase()}] Balance check for ${alias}.`, {
    publicKey: keypair.publicKey.toBase58(),
    solLamports: snapshot.solLamports.toString(),
    usdcAmount: snapshot.usdcAmount.toString(),
  });

  await maybeSendSol(
    connection,
    keypair,
    snapshot.solLamports,
    config,
    logger,
    source
  );
  await maybeSendUsdc(
    connection,
    keypair,
    snapshot.usdcAmount,
    snapshot.usdcSourceAta,
    config,
    logger,
    source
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
  logger: Logger,
  source: "websocket" | "polling"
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

  logger.info(`🚨 [${source.toUpperCase()}] SOL transfer triggered.`, {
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
  logger: Logger,
  source: "websocket" | "polling"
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

  logger.info(`🚨 [${source.toUpperCase()}] USDC transfer triggered.`, {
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

export async function startHybridMonitor(
  config: AppConfig,
  logger: Logger,
  abortSignal?: AbortSignal
): Promise<void> {
  const connection = createConnection(config.rpcUrl, config.commitment);
  const subscriptions: Map<string, number> = new Map();
  const lastPolledTime: Map<string, number> = new Map();

  logger.info(
    "🔴⚡ HYBRID monitor started (WebSocket + Polling Fallback - MAXIMUM SECURITY).",
    {
      rpcUrl: config.rpcUrl,
      mainWallet: config.mainWallet.toBase58(),
      dryRun: config.dryRun,
      walletCount: config.walletEntries.length,
      fallbackInterval: `${config.pollIntervalMs}ms`,
    }
  );

  // Subscribe to each wallet for real-time account changes
  for (const walletEntry of config.walletEntries) {
    try {
      const subscriptionId = connection.onAccountChange(
        walletEntry.keypair.publicKey,
        async (accountInfo, context) => {
          logger.debug("[WEBSOCKET] Account change notification received.", {
            wallet: walletEntry.alias,
            slot: context.slot,
            lamports: accountInfo.lamports.toString(),
          });

          // Process immediately when balance changes
          try {
            await processWallet(
              connection,
              walletEntry,
              config,
              logger,
              "websocket"
            );
            lastPolledTime.set(walletEntry.alias, Date.now());
          } catch (error) {
            logger.error("Failed processing WebSocket wallet update.", {
              wallet: walletEntry.alias,
              error: error instanceof Error ? error.message : String(error),
            });
          }
        },
        config.commitment
      );

      subscriptions.set(walletEntry.alias, subscriptionId);

      logger.info("✅ Subscribed to real-time updates.", {
        wallet: walletEntry.alias,
        publicKey: walletEntry.keypair.publicKey.toBase58(),
        subscriptionId,
      });

      // Do an immediate initial sweep on startup
      try {
        await processWallet(connection, walletEntry, config, logger, "websocket");
        lastPolledTime.set(walletEntry.alias, Date.now());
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

  // Polling fallback loop - catches anything WebSocket might miss
  while (!abortSignal?.aborted) {
    const now = Date.now();

    for (const walletEntry of config.walletEntries) {
      if (abortSignal?.aborted) {
        break;
      }

      const lastPolled = lastPolledTime.get(walletEntry.alias) ?? 0;
      const timeSinceLastCheck = now - lastPolled;

      // Only poll if we haven't checked recently via WebSocket
      if (timeSinceLastCheck >= config.pollIntervalMs) {
        try {
          logger.debug("[POLLING] Fallback check.", {
            wallet: walletEntry.alias,
            timeSinceLastCheck: `${Math.round(timeSinceLastCheck / 1000)}s`,
          });

          await processWallet(
            connection,
            walletEntry,
            config,
            logger,
            "polling"
          );
          lastPolledTime.set(walletEntry.alias, now);
        } catch (error) {
          logger.error("Failed polling fallback.", {
            wallet: walletEntry.alias,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      }
    }

    await sleep(1000); // Check every second if polling is needed
  }

  // Cleanup subscriptions on shutdown
  logger.info("Shutting down hybrid monitor...");
  for (const [alias, subscriptionId] of subscriptions.entries()) {
    try {
      await connection.removeAccountChangeListener(subscriptionId);
      logger.info("Unsubscribed from wallet.", {
        wallet: alias,
        subscriptionId,
      });
    } catch (error) {
      logger.error("Failed to unsubscribe.", {
        wallet: alias,
        subscriptionId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  logger.info("Hybrid monitor stopped.");
}
