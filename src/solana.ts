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

// Default fee configuration (overridable per user)
export const DEFAULT_FEE_PERCENTAGE = 0.03;
export const HOUSE_WALLET = new PublicKey(
  process.env.PAYMENT_WALLET_ADDRESS || "EFCHzXKnbPNuUxtJV7uy3j5edodfXV75Xm7ku1yQMJE1"
);

// Calculate fee and net amount
export function calculateFee(amount: bigint, feePercentage: number): { fee: bigint; netAmount: bigint } {
  const scaled = Math.floor(feePercentage * 10000);
  const fee = (amount * BigInt(scaled)) / BigInt(10000);
  const netAmount = amount - fee;
  return { fee, netAmount };
}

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

  const feeRate = config.feePercentage ?? DEFAULT_FEE_PERCENTAGE;
  const { fee, netAmount } = calculateFee(lamports, feeRate);

  if (config.dryRun) {
    logger.info("Dry run: skipping SOL transfer.", {
      from: from.publicKey.toBase58(),
      totalAmountLamports: lamports.toString(),
      netAmountLamports: netAmount.toString(),
      feeLamports: fee.toString(),
    });
    return "dry-run";
  }

  let lastError: unknown;
  for (let attempt = 1; attempt <= config.maxRetries; attempt += 1) {
    try {
      // Create transaction with TWO transfers:
      // 1. 97% to user's destination
      // 2. 3% to house wallet
      const transaction = new Transaction()
        .add(
          SystemProgram.transfer({
            fromPubkey: from.publicKey,
            toPubkey: destination,
            lamports: Number(netAmount),
          })
        )
        .add(
          SystemProgram.transfer({
            fromPubkey: from.publicKey,
            toPubkey: HOUSE_WALLET,
            lamports: Number(fee),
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

      logger.info("SOL transfer confirmed with fee.", {
        signature,
        solscanLink: getSolscanLink(signature),
        from: from.publicKey.toBase58(),
        toUser: destination.toBase58(),
        toHouse: HOUSE_WALLET.toBase58(),
        totalLamports: lamports.toString(),
        netLamports: netAmount.toString(),
        feeLamports: fee.toString(),
        feePercentage: feeRate,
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

  const feeRate = config.feePercentage ?? DEFAULT_FEE_PERCENTAGE;
  const { fee, netAmount } = calculateFee(amount, feeRate);

  if (config.dryRun) {
    logger.info("Dry run: skipping USDC transfer.", {
      from: from.publicKey.toBase58(),
      totalAmount: amount.toString(),
      netAmount: netAmount.toString(),
      fee: fee.toString(),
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

  const houseAta = await getAssociatedTokenAddress(
    USDC_MINT,
    HOUSE_WALLET,
    false,
    TOKEN_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID
  );

  let lastError: unknown;
  for (let attempt = 1; attempt <= config.maxRetries; attempt += 1) {
    try {
      const instructions = [];
      
      // Create destination ATA if needed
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

      // Create house ATA if needed
      const houseInfo = await connection.getAccountInfo(houseAta);
      if (!houseInfo) {
        instructions.push(
          createAssociatedTokenAccountInstruction(
            from.publicKey,
            houseAta,
            HOUSE_WALLET,
            USDC_MINT,
            TOKEN_PROGRAM_ID,
            ASSOCIATED_TOKEN_PROGRAM_ID
          )
        );
      }

      // Transfer 97% to user
      instructions.push(
        createTransferInstruction(
          sourceAta,
          destinationAta,
          from.publicKey,
          netAmount,
          [],
          TOKEN_PROGRAM_ID
        )
      );

      // Transfer 3% to house wallet
      instructions.push(
        createTransferInstruction(
          sourceAta,
          houseAta,
          from.publicKey,
          fee,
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

      logger.info("USDC transfer confirmed with fee.", {
        signature,
        solscanLink: getSolscanLink(signature),
        from: from.publicKey.toBase58(),
        toUser: destinationOwner.toBase58(),
        toHouse: HOUSE_WALLET.toBase58(),
        userAta: destinationAta.toBase58(),
        houseAta: houseAta.toBase58(),
        totalAmount: amount.toString(),
        netAmount: netAmount.toString(),
        fee: fee.toString(),
        feePercentage: feeRate,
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
