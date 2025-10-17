import { Connection, Keypair, PublicKey, Transaction, Commitment } from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  createAssociatedTokenAccountInstruction,
  createTransferInstruction,
  getAssociatedTokenAddress,
} from "@solana/spl-token";

import { AppConfig, CommitmentLevel } from "./config";
import { Logger } from "./logger";
import { sleep, getSolscanLink } from "./utils";

export interface NFTToken {
  mint: PublicKey;
  tokenAccount: PublicKey;
  amount: number;
  programId: PublicKey;
}

/**
 * Fetches all NFT tokens owned by a wallet
 * NFTs are identified as tokens with:
 * - Amount = 1
 * - Decimals = 0
 * Checks BOTH standard SPL Token and Token-2022 programs
 */
export async function fetchNFTTokens(
  connection: Connection,
  owner: PublicKey,
  commitment: CommitmentLevel
): Promise<NFTToken[]> {
  const nfts: NFTToken[] = [];

  try {
    // Check standard SPL Token program
    const tokenAccounts = await connection.getParsedTokenAccountsByOwner(
      owner,
      { programId: TOKEN_PROGRAM_ID },
      commitment as Commitment
    );

    for (const account of tokenAccounts.value) {
      const parsedInfo = account.account.data.parsed?.info;
      if (!parsedInfo) continue;

      const amount = parsedInfo.tokenAmount?.uiAmount ?? 0;
      const decimals = parsedInfo.tokenAmount?.decimals ?? 0;

      // NFTs typically have:
      // - Amount = 1
      // - Decimals = 0
      if (amount === 1 && decimals === 0) {
        nfts.push({
          mint: new PublicKey(parsedInfo.mint),
          tokenAccount: account.pubkey,
          amount: 1,
          programId: TOKEN_PROGRAM_ID,
        });
      }
    }
  } catch (error) {
    throw new Error(
      `Failed to fetch SPL Token NFTs: ${error instanceof Error ? error.message : String(error)}`
    );
  }

  try {
    // ALSO check Token-2022 program (Token Extensions)
    const token2022Accounts = await connection.getParsedTokenAccountsByOwner(
      owner,
      { programId: TOKEN_2022_PROGRAM_ID },
      commitment as Commitment
    );

    for (const account of token2022Accounts.value) {
      const parsedInfo = account.account.data.parsed?.info;
      if (!parsedInfo) continue;

      const amount = parsedInfo.tokenAmount?.uiAmount ?? 0;
      const decimals = parsedInfo.tokenAmount?.decimals ?? 0;

      if (amount === 1 && decimals === 0) {
        nfts.push({
          mint: new PublicKey(parsedInfo.mint),
          tokenAccount: account.pubkey,
          amount: 1,
          programId: TOKEN_2022_PROGRAM_ID,
        });
      }
    }
  } catch (error) {
    // Token-2022 might not be available on all RPC nodes, don't fail
    console.warn(`Could not fetch Token-2022 NFTs: ${error instanceof Error ? error.message : String(error)}`);
  }

  return nfts;
}

/**
 * Transfers an NFT from one wallet to another
 */
export async function transferNFT(
  connection: Connection,
  from: Keypair,
  sourceTokenAccount: PublicKey,
  nftMint: PublicKey,
  destinationOwner: PublicKey,
  programId: PublicKey,
  config: AppConfig,
  logger: Logger
): Promise<string> {
  if (config.dryRun) {
    logger.info("Dry run: skipping NFT transfer.", {
      from: from.publicKey.toBase58(),
      nftMint: nftMint.toBase58(),
    });
    return "dry-run";
  }

  let lastError: unknown;
  for (let attempt = 1; attempt <= config.maxRetries; attempt += 1) {
    try {
      // Get destination ATA for the NFT (use correct program ID)
      const destinationAta = await getAssociatedTokenAddress(
        nftMint,
        destinationOwner,
        false,
        programId,
        ASSOCIATED_TOKEN_PROGRAM_ID
      );

      const instructions = [];

      // Check if destination ATA exists, create if not
      const destinationInfo = await connection.getAccountInfo(destinationAta);
      if (!destinationInfo) {
        instructions.push(
          createAssociatedTokenAccountInstruction(
            from.publicKey,
            destinationAta,
            destinationOwner,
            nftMint,
            programId,
            ASSOCIATED_TOKEN_PROGRAM_ID
          )
        );
      }

      // Transfer the NFT (amount = 1)
      instructions.push(
        createTransferInstruction(
          sourceTokenAccount,
          destinationAta,
          from.publicKey,
          1, // NFTs have amount = 1
          [],
          programId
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

      logger.info("NFT transfer confirmed.", {
        signature,
        solscanLink: getSolscanLink(signature),
        from: from.publicKey.toBase58(),
        to: destinationOwner.toBase58(),
        nftMint: nftMint.toBase58(),
        destinationAta: destinationAta.toBase58(),
      });

      return signature;
    } catch (error) {
      lastError = error;
      logger.warn("NFT transfer attempt failed.", {
        attempt,
        nftMint: nftMint.toBase58(),
        error: error instanceof Error ? error.message : String(error),
      });
      if (attempt < config.maxRetries) {
        await sleep(config.retryBackoffMs * attempt);
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Unknown error during NFT transfer.");
}

/**
 * Processes and transfers all NFTs from a wallet to the main wallet
 */
export async function sweepNFTs(
  connection: Connection,
  walletKeypair: Keypair,
  mainWallet: PublicKey,
  config: AppConfig,
  logger: Logger
): Promise<number> {
  try {
    const nfts = await fetchNFTTokens(
      connection,
      walletKeypair.publicKey,
      config.commitment
    );

    if (nfts.length === 0) {
      logger.debug("No NFTs found in wallet.", {
        wallet: walletKeypair.publicKey.toBase58(),
      });
      return 0;
    }

    logger.info(`Found ${nfts.length} NFT(s) to transfer.`, {
      from: walletKeypair.publicKey.toBase58(),
      to: mainWallet.toBase58(),
      nftCount: nfts.length,
    });

    let successCount = 0;
    for (const nft of nfts) {
      try {
        logger.info("Preparing NFT transfer.", {
          from: walletKeypair.publicKey.toBase58(),
          to: mainWallet.toBase58(),
          nftMint: nft.mint.toBase58(),
        });

        await transferNFT(
          connection,
          walletKeypair,
          nft.tokenAccount,
          nft.mint,
          mainWallet,
          nft.programId,
          config,
          logger
        );

        successCount++;
      } catch (error) {
        logger.error("NFT transfer failed.", {
          from: walletKeypair.publicKey.toBase58(),
          nftMint: nft.mint.toBase58(),
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }

    logger.info(`NFT sweep completed. ${successCount}/${nfts.length} transferred.`, {
      wallet: walletKeypair.publicKey.toBase58(),
      successCount,
      totalNfts: nfts.length,
    });

    return successCount;
  } catch (error) {
    logger.error("Failed to sweep NFTs.", {
      wallet: walletKeypair.publicKey.toBase58(),
      error: error instanceof Error ? error.message : String(error),
    });
    return 0;
  }
}
