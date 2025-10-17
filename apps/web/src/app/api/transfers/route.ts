import { NextResponse } from "next/server";
import { stackServerApp } from "@/stack";
import { prisma } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const user = await stackServerApp.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(request.url);
    const limitParam = url.searchParams.get("limit");
    const limit = Math.min(
      Math.max(Number.parseInt(limitParam ?? "", 10) || 0, 1),
      20,
    );

    const [totalTransfers, recentTransfers] = await Promise.all([
      prisma.transferLog.count({
        where: { userId: user.id },
      }),
      prisma.transferLog.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: limit,
      }),
    ]);

    return NextResponse.json({
      totalTransfers,
      recentTransfers: recentTransfers.map((transfer) => ({
        id: transfer.id,
        tokenType: transfer.tokenType,
        amount: transfer.amount,
        status: transfer.status,
        signature: transfer.signature,
        fromWallet: transfer.fromWallet,
        toWallet: transfer.toWallet,
        createdAt: transfer.createdAt.toISOString(),
        errorMsg: transfer.errorMsg,
      })),
    });
  } catch (error) {
    console.error("Transfers GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch transfers" },
      { status: 500 },
    );
  }
}
