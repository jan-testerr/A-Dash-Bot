import { NextResponse } from "next/server";
import { stackServerApp } from "@/stack";
import { prisma } from "@/lib/db";

export async function POST() {
  try {
    const user = await stackServerApp.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await prisma.monitorConfig.update({
      where: { userId: user.id },
      data: { isActive: false },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Monitor stop error:", error);
    return NextResponse.json(
      { error: "Failed to stop monitoring" },
      { status: 500 }
    );
  }
}
