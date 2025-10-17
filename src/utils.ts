import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { USDC_DECIMALS } from "./config";

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function formatLamports(lamports: bigint): number {
  return Number(lamports) / LAMPORTS_PER_SOL;
}

export function formatUsdc(amount: bigint): number {
  const divisor = 10 ** USDC_DECIMALS;
  return Number(amount) / divisor;
}

export function getSolscanLink(signature: string): string {
  return `https://solscan.io/tx/${signature}`;
}
