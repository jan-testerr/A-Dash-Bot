import {
  Commitment,
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountInstruction,
  createTransferInstruction,
  getAssociatedTokenAddress,
} from "@solana/spl-token";

import { AppConfig, CommitmentLevel, USDC_MINT_ADDRESS } from "./config";
import { Logger } from "./logger";
import { sleep, getSolscanLink } from "./utils";

export const USDC_MINT = new PublicKey(USDC_MINT_ADDRESS);

export interface WalletSnapshot {
  solLamports: bigint;
  usdcAmount: bigint;
  usdcSourceAta: PublicKey | null;
}

export function createConnection(
  rpcUrl: string,
  commitment: CommitmentLevel
): Connection {
  const connection = new Connection(rpcUrl, {
    commitment: commitment as Commitment,
  });
  return connection;
}

export async function fetchWalletSnapshot(
  connection: Connection,
  wallet: PublicKey,
  commitment: CommitmentLevel
): Promise<WalletSnapshot> {
  const balanceLamports = await connection.getBalance(wallet, commitment);
  const parsedUsdc = await connection.getParsedTokenAccountsByOwner(
    wallet,
    { mint: USDC_MINT },
    commitment
  );

  let usdcAmount = 0n;
  let sourceAta: PublicKey | null = null;
  const account =
    parsedUsdc.value.length > 0 ? parsedUsdc.value[0] : undefined;
  if (account) {
    sourceAta = account.pubkey;
    const tokenAmount =
      account.account.data.parsed?.info?.tokenAmount?.amount ?? "0";
    try {
      usdcAmount = BigInt(tokenAmount);
    } catch {
      usdcAmount = 0n;
    }
  }

  return {
    solLamports: BigInt(balanceLamports),
    usdcAmount,
    usdcSourceAta: sourceAta,
  };
}

export async function sendSolTransfer(
  connection: Connection,
  from: Keypair,
  destination: PublicKey,
  lamports: bigint,
  config: AppConfig,
  logger: Logger
): Promise<string> {
  if (lamports <= 0n) {
    throw new Error("SOL transfer amount must be greater than zero.");
  }

  if (config.dryRun) {
    logger.info("Dry run: skipping SOL transfer.", {
      from: from.publicKey.toBase58(),
      amountLamports: lamports.toString(),
    });
    return "dry-run";
  }

  let lastError: unknown;
  for (let attempt = 1; attempt <= config.maxRetries; attempt += 1) {
    try {
      const transaction = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: from.publicKey,
          toPubkey: destination,
          lamports: Number(lamports),
        })
      );
      transaction.feePayer = from.publicKey;

      const latestBlockhash = await connection.getLatestBlockhash(
        config.commitment
      );
      transaction.recentBlockhash = latestBlockhash.blockhash;

      const signature = await connection.sendTransaction(transaction, [from], {
        preflightCommitment: config.commitment,
      });

      await connection.confirmTransaction(
        {
          signature,
          blockhash: latestBlockhash.blockhash,
          lastValidBlockHeight: latestBlockhash.lastValidBlockHeight,
        },
        config.commitment
      );

      logger.info("SOL transfer confirmed.", {
        signature,
        solscanLink: getSolscanLink(signature),
        from: from.publicKey.toBase58(),
        to: destination.toBase58(),
        lamports: lamports.toString(),
      });

      return signature;
    } catch (error) {
      lastError = error;
      logger.warn("SOL transfer attempt failed.", {
        attempt,
        error: error instanceof Error ? error.message : String(error),
      });
      if (attempt < config.maxRetries) {
        await sleep(config.retryBackoffMs * attempt);
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Unknown error during SOL transfer.");
}

export async function sendUsdcTransfer(
  connection: Connection,
  from: Keypair,
  sourceAta: PublicKey,
  destinationOwner: PublicKey,
  amount: bigint,
  config: AppConfig,
  logger: Logger
): Promise<string> {
  if (amount <= 0n) {
    throw new Error("USDC transfer amount must be greater than zero.");
  }

  if (config.dryRun) {
    logger.info("Dry run: skipping USDC transfer.", {
      from: from.publicKey.toBase58(),
      amount: amount.toString(),
    });
    return "dry-run";
  }

  const destinationAta = await getAssociatedTokenAddress(
    USDC_MINT,
    destinationOwner,
    false,
    TOKEN_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID
  );

  let lastError: unknown;
  for (let attempt = 1; attempt <= config.maxRetries; attempt += 1) {
    try {
      const instructions = [];
      const destinationInfo = await connection.getAccountInfo(destinationAta);
      if (!destinationInfo) {
        instructions.push(
          createAssociatedTokenAccountInstruction(
            from.publicKey,
            destinationAta,
            destinationOwner,
            USDC_MINT,
            TOKEN_PROGRAM_ID,
            ASSOCIATED_TOKEN_PROGRAM_ID
          )
        );
      }

      instructions.push(
        createTransferInstruction(
          sourceAta,
          destinationAta,
          from.publicKey,
          amount,
          [],
          TOKEN_PROGRAM_ID
        )
      );

      const transaction = new Transaction().add(...instructions);
      transaction.feePayer = from.publicKey;

      const latestBlockhash = await connection.getLatestBlockhash(
        config.commitment
      );
      transaction.recentBlockhash = latestBlockhash.blockhash;

      const signature = await connection.sendTransaction(transaction, [from], {
        preflightCommitment: config.commitment,
        maxRetries: config.maxRetries,
      });

      await connection.confirmTransaction(
        {
          signature,
          blockhash: latestBlockhash.blockhash,
          lastValidBlockHeight: latestBlockhash.lastValidBlockHeight,
        },
        config.commitment
      );

      logger.info("USDC transfer confirmed.", {
        signature,
        solscanLink: getSolscanLink(signature),
        from: from.publicKey.toBase58(),
        to: destinationOwner.toBase58(),
        destinationAta: destinationAta.toBase58(),
        amount: amount.toString(),
      });

      return signature;
    } catch (error) {
      lastError = error;
      logger.warn("USDC transfer attempt failed.", {
        attempt,
        error: error instanceof Error ? error.message : String(error),
      });
      if (attempt < config.maxRetries) {
        await sleep(config.retryBackoffMs * attempt);
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Unknown error during USDC transfer.");
}
