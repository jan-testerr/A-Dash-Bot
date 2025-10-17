import { NextResponse } from "next/server";
import { stackServerApp } from "@/stack";
import { prisma } from "@/lib/db";

export async function POST() {
  try {
    const user = await stackServerApp.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const config = await prisma.monitorConfig.findUnique({
      where: { userId: user.id },
    });

    if (!config) {
      return NextResponse.json(
        { error: "No configuration found. Please configure settings first." },
        { status: 400 }
      );
    }

    if (!config.mainWallet || config.walletSecretKeys.length === 0) {
      return NextResponse.json(
        { error: "Please configure wallets in Settings before starting" },
        { status: 400 }
      );
    }

    await prisma.monitorConfig.update({
      where: { userId: user.id },
      data: { isActive: true },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Monitor start error:", error);
    return NextResponse.json(
      { error: "Failed to start monitoring" },
      { status: 500 }
    );
  }
}
