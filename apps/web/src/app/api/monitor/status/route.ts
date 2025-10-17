import { NextResponse } from "next/server";
import { stackServerApp } from "@/stack";
import { prisma } from "@/lib/db";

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
      return NextResponse.json({
        isActive: false,
        lastRunAt: null,
        walletCount: 0,
      });
    }

    return NextResponse.json({
      isActive: config.isActive,
      lastRunAt: config.lastRunAt?.toISOString() || null,
      walletCount: config.walletSecretKeys.length,
    });
  } catch (error) {
    console.error("Monitor status error:", error);
    return NextResponse.json(
      { error: "Failed to fetch monitor status" },
      { status: 500 }
    );
  }
}
