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

interface SubscriptionState {
  subscriptionId: number;
  walletEntry: WalletEntry;
  rpcName: string;
}

// Track which wallets are currently being processed to avoid duplicate transfers
const processingWallets = new Set<string>();

async function processWalletImmediate(
  connection: Connection,
  walletEntry: WalletEntry,
  config: AppConfig,
  logger: Logger,
  source: string
): Promise<void> {
  const { keypair, alias } = walletEntry;
  const walletKey = keypair.publicKey.toBase58();

  // Prevent duplicate processing if both WebSockets notify simultaneously
  if (processingWallets.has(walletKey)) {
    logger.debug(`[${source}] Skipping - already processing ${alias}`, {
      publicKey: walletKey,
    });
    return;
  }

  processingWallets.add(walletKey);

  try {
    const snapshot = await fetchWalletSnapshot(
      connection,
      keypair.publicKey,
      config.commitment
    );

    logger.debug(`[${source}] Balance check for ${alias}.`, {
      publicKey: walletKey,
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
  } finally {
    // Release the lock after processing
    setTimeout(() => processingWallets.delete(walletKey), 2000);
  }
}

async function maybeSendSol(
  connection: Connection,
  keypair: Keypair,
  solLamports: bigint,
  config: AppConfig,
  logger: Logger,
  source: string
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

  logger.info(`🚨 [${source}] SOL transfer triggered.`, {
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
  source: string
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

  logger.info(`🚨 [${source}] USDC transfer triggered.`, {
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

export async function startDualWebSocketMonitor(
  config: AppConfig,
  logger: Logger,
  abortSignal?: AbortSignal
): Promise<void> {
  const primaryConnection = createConnection(config.rpcUrl, config.commitment);
  const subscriptions: SubscriptionState[] = [];
  const lastPolledTime: Map<string, number> = new Map();

  logger.info(
    "🔴🔴 DUAL WebSocket monitor started (MAXIMUM REDUNDANCY + SPEED).",
    {
      primaryRpc: config.rpcUrl,
      backupRpcs: config.rpcBackupUrls,
      mainWallet: config.mainWallet.toBase58(),
      dryRun: config.dryRun,
      walletCount: config.walletEntries.length,
    }
  );

  // Set up primary RPC WebSocket subscriptions
  for (const walletEntry of config.walletEntries) {
    try {
      const subscriptionId = primaryConnection.onAccountChange(
        walletEntry.keypair.publicKey,
        async (accountInfo, context) => {
          logger.debug("[PRIMARY-WS] Account change notification.", {
            wallet: walletEntry.alias,
            slot: context.slot,
            lamports: accountInfo.lamports.toString(),
          });

          try {
            await processWalletImmediate(
              primaryConnection,
              walletEntry,
              config,
              logger,
              "PRIMARY-WS"
            );
            lastPolledTime.set(walletEntry.alias, Date.now());
          } catch (error) {
            logger.error("[PRIMARY-WS] Failed processing wallet update.", {
              wallet: walletEntry.alias,
              error: error instanceof Error ? error.message : String(error),
            });
          }
        },
        config.commitment
      );

      subscriptions.push({
        subscriptionId,
        walletEntry,
        rpcName: "PRIMARY",
      });

      logger.info("✅ [PRIMARY] Subscribed to real-time updates.", {
        wallet: walletEntry.alias,
        publicKey: walletEntry.keypair.publicKey.toBase58(),
        rpcUrl: config.rpcUrl,
      });
    } catch (error) {
      logger.error("[PRIMARY] Failed to subscribe to wallet.", {
        wallet: walletEntry.alias,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  // Set up backup RPC WebSocket subscriptions (if available)
  if (config.rpcBackupUrls.length > 0) {
    const backupUrl = config.rpcBackupUrls[0];
    if (!backupUrl) {
      logger.warn("Backup RPC URL is undefined, skipping backup WebSocket.");
    } else {
      const backupConnection = createConnection(backupUrl, config.commitment);

      logger.info("Setting up BACKUP WebSocket connection...", {
        backupRpc: backupUrl,
      });

      for (const walletEntry of config.walletEntries) {
        try {
          const subscriptionId = backupConnection.onAccountChange(
            walletEntry.keypair.publicKey,
            async (accountInfo, context) => {
              logger.debug("[BACKUP-WS] Account change notification.", {
                wallet: walletEntry.alias,
                slot: context.slot,
                lamports: accountInfo.lamports.toString(),
              });

              try {
                await processWalletImmediate(
                  backupConnection,
                  walletEntry,
                  config,
                  logger,
                  "BACKUP-WS"
                );
                lastPolledTime.set(walletEntry.alias, Date.now());
              } catch (error) {
                logger.error("[BACKUP-WS] Failed processing wallet update.", {
                  wallet: walletEntry.alias,
                  error: error instanceof Error ? error.message : String(error),
                });
              }
            },
            config.commitment
          );

          subscriptions.push({
            subscriptionId,
            walletEntry,
            rpcName: "BACKUP",
          });

          logger.info("✅ [BACKUP] Subscribed to real-time updates.", {
            wallet: walletEntry.alias,
            publicKey: walletEntry.keypair.publicKey.toBase58(),
            rpcUrl: backupUrl,
          });
        } catch (error) {
          logger.error("[BACKUP] Failed to subscribe to wallet.", {
            wallet: walletEntry.alias,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      }
    }
  } else {
    logger.warn(
      "No backup RPC URLs configured. Add RPC_BACKUP_URLS for dual WebSocket redundancy."
    );
  }

  // Do initial sweep on startup
  for (const walletEntry of config.walletEntries) {
    try {
      await processWalletImmediate(
        primaryConnection,
        walletEntry,
        config,
        logger,
        "STARTUP"
      );
      lastPolledTime.set(walletEntry.alias, Date.now());
    } catch (error) {
      logger.error("Failed initial sweep.", {
        wallet: walletEntry.alias,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  // Final polling fallback - only if BOTH WebSockets miss something (very rare)
  while (!abortSignal?.aborted) {
    const now = Date.now();

    for (const walletEntry of config.walletEntries) {
      if (abortSignal?.aborted) {
        break;
      }

      const lastPolled = lastPolledTime.get(walletEntry.alias) ?? 0;
      const timeSinceLastCheck = now - lastPolled;

      // Only poll if we haven't checked recently via either WebSocket
      if (timeSinceLastCheck >= config.pollIntervalMs) {
        try {
          logger.debug("[POLLING] Final fallback check.", {
            wallet: walletEntry.alias,
            timeSinceLastCheck: `${Math.round(timeSinceLastCheck / 1000)}s`,
          });

          await processWalletImmediate(
            primaryConnection,
            walletEntry,
            config,
            logger,
            "POLLING"
          );
          lastPolledTime.set(walletEntry.alias, now);
        } catch (error) {
          logger.error("[POLLING] Failed fallback check.", {
            wallet: walletEntry.alias,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      }
    }

    await sleep(1000); // Check every second if polling is needed
  }

  // Cleanup subscriptions on shutdown
  logger.info("Shutting down dual WebSocket monitor...");
  for (const sub of subscriptions) {
    try {
      if (sub.rpcName === "PRIMARY") {
        await primaryConnection.removeAccountChangeListener(
          sub.subscriptionId
        );
      }
      logger.info(`Unsubscribed from ${sub.rpcName} WebSocket.`, {
        wallet: sub.walletEntry.alias,
        subscriptionId: sub.subscriptionId,
      });
    } catch (error) {
      logger.error("Failed to unsubscribe.", {
        rpcName: sub.rpcName,
        subscriptionId: sub.subscriptionId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  logger.info("Dual WebSocket monitor stopped.");
}
