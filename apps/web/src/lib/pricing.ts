// Transaction-based fee model
export const FEE_PERCENTAGE = 0.03; // 3% fee on SOL and USDC transfers
export const HOUSE_WALLET = process.env.PAYMENT_WALLET_ADDRESS || ""; // Your wallet that receives fees

export const PRICING = {
  free: {
    label: "Free Forever",
    feePercentage: 3,
    features: [
      "Unlimited wallet monitoring",
      "Real-time WebSocket monitoring",
      "Auto-transfer SOL & USDC (3% fee)",
      "Auto-transfer NFTs (FREE)",
      "No monthly charges",
      "Pay only when you use it",
      "Advanced settings",
      "Transfer history"
    ]
  }
} as const;

export type PlanType = keyof typeof PRICING;

export const USDC_MINT_ADDRESS = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
export const USDC_DECIMALS = 6;

// Calculate fee and net amount
export function calculateFee(amount: bigint): { fee: bigint; netAmount: bigint } {
  const fee = (amount * BigInt(Math.floor(FEE_PERCENTAGE * 10000))) / BigInt(10000);
  const netAmount = amount - fee;
  return { fee, netAmount };
}
