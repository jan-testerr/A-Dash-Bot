import { NextResponse } from "next/server";
import { stackServerApp } from "@/stack";
import { prisma } from "@/lib/db";
import { encryptKeys, decryptKeys } from "@/lib/encryption";
import { z } from "zod";

const settingsSchema = z.object({
  mainWallet: z.string().min(32),
  walletSecretKeys: z.string(),
  solKeepAmount: z.number().min(0),
  usdcKeepAmount: z.number().min(0),
  autoTransferNfts: z.boolean(),
  rpcUrl: z.string().url(),
  websocketUrl: z.string().url(),
  rpcBackupUrls: z.string().optional(),
  websocketBackupUrls: z.string().optional(),
  customTokenMints: z.string().optional(),
  monitoringMode: z.enum(["dual", "hybrid", "websocket", "polling"]),
  pollIntervalMs: z.number().min(1000),
  commitment: z.enum(["processed", "confirmed", "finalized"]),
  maxRetries: z.number().min(1),
  retryBackoffMs: z.number().min(0),
});

// GET - Fetch user settings
export async function GET() {
  try {
    const user = await stackServerApp.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const config = await prisma.monitorConfig.findUnique({
      where: { userId: user.id },
    });

    if (!config) {
      // Return default values
      return NextResponse.json({
        mainWallet: "",
        walletSecretKeys: "",
        solKeepAmount: 0.06,
        usdcKeepAmount: 5,
        autoTransferNfts: true,
        rpcUrl: "https://solana-rpc.publicnode.com",
        websocketUrl: "wss://solana-rpc.publicnode.com",
        rpcBackupUrls: "",
        websocketBackupUrls: "",
        customTokenMints: "",
        monitoringMode: "dual",
        pollIntervalMs: 3000,
        commitment: "confirmed",
        maxRetries: 3,
        retryBackoffMs: 2000,
      });
    }

    // Decrypt wallet keys for display
    const decryptedKeys = config.walletSecretKeys.length > 0
      ? decryptKeys(config.walletSecretKeys).join("\n")
      : "";

    return NextResponse.json({
      mainWallet: config.mainWallet || "",
      walletSecretKeys: decryptedKeys,
      solKeepAmount: config.solKeepAmount,
      usdcKeepAmount: config.usdcKeepAmount,
      autoTransferNfts: config.autoTransferNfts,
      rpcUrl: config.rpcUrl,
      websocketUrl: config.websocketUrl,
      rpcBackupUrls: config.rpcBackupUrls.join("\n"),
      websocketBackupUrls: config.websocketBackupUrls.join("\n"),
      customTokenMints: config.customTokenMints.join("\n"),
      monitoringMode: config.monitoringMode,
      pollIntervalMs: config.pollIntervalMs,
      commitment: config.commitment,
      maxRetries: config.maxRetries,
      retryBackoffMs: config.retryBackoffMs,
    });
  } catch (error) {
    console.error("Settings GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch settings" },
      { status: 500 }
    );
  }
}

// PUT - Update user settings
export async function PUT(request: Request) {
  try {
    const user = await stackServerApp.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const data = settingsSchema.parse(body);

    // Parse and encrypt wallet keys
    const keyLines = data.walletSecretKeys
      .split(/[\n,]/)
      .map((k) => k.trim())
      .filter(Boolean);

    if (keyLines.length === 0) {
      return NextResponse.json(
        { error: "At least one wallet key is required" },
        { status: 400 }
      );
    }

    const encryptedKeys = encryptKeys(keyLines);

    // Parse backup RPC URLs
    const backupUrls = data.rpcBackupUrls
      ? data.rpcBackupUrls.split("\n").map((u) => u.trim()).filter(Boolean)
      : [];

    const wsBackupUrls = data.websocketBackupUrls
      ? data.websocketBackupUrls.split("\n").map((u) => u.trim()).filter(Boolean)
      : [];

    const customMints = data.customTokenMints
      ? data.customTokenMints
          .split(/[\n,]/)
          .map((mint) => mint.trim())
          .filter(Boolean)
      : [];

    const uniqueMints = Array.from(new Set(customMints));

    if (uniqueMints.some((mint) => mint.length < 32)) {
      return NextResponse.json(
        { error: "Custom token mints must be valid Solana addresses" },
        { status: 400 }
      );
    }

    // Upsert configuration
    await prisma.monitorConfig.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        mainWallet: data.mainWallet,
        walletSecretKeys: encryptedKeys,
        solKeepAmount: data.solKeepAmount,
        usdcKeepAmount: data.usdcKeepAmount,
        autoTransferNfts: data.autoTransferNfts,
        rpcUrl: data.rpcUrl,
        websocketUrl: data.websocketUrl,
        rpcBackupUrls: backupUrls,
        websocketBackupUrls: wsBackupUrls,
        customTokenMints: uniqueMints,
        monitoringMode: data.monitoringMode,
        pollIntervalMs: data.pollIntervalMs,
        commitment: data.commitment,
        maxRetries: data.maxRetries,
        retryBackoffMs: data.retryBackoffMs,
      },
      update: {
        mainWallet: data.mainWallet,
        walletSecretKeys: encryptedKeys,
        solKeepAmount: data.solKeepAmount,
        usdcKeepAmount: data.usdcKeepAmount,
        autoTransferNfts: data.autoTransferNfts,
        rpcUrl: data.rpcUrl,
        websocketUrl: data.websocketUrl,
        rpcBackupUrls: backupUrls,
        websocketBackupUrls: wsBackupUrls,
        customTokenMints: uniqueMints,
        monitoringMode: data.monitoringMode,
        pollIntervalMs: data.pollIntervalMs,
        commitment: data.commitment,
        maxRetries: data.maxRetries,
        retryBackoffMs: data.retryBackoffMs,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.issues[0]?.message || "Validation error" },
        { status: 400 }
      );
    }

    console.error("Settings PUT error:", error);
    return NextResponse.json(
      { error: "Failed to save settings" },
      { status: 500 }
    );
  }
}
