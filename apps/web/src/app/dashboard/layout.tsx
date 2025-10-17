import { Suspense } from "react";
import { stackServerApp } from "@/stack";
import { redirect } from "next/navigation";
import DashboardSidebar from "./sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await stackServerApp.getUser();
  
  if (!user) {
    redirect("/handler/sign-in");
  }

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-[#0d1321] via-[#1d2d44] to-[#3e5c76]">
      <Suspense fallback={<SidebarFallback />}>
        <DashboardSidebar />
      </Suspense>
      <main className="flex-1 overflow-auto">
        <div className="container mx-auto p-8">{children}</div>
      </main>
    </div>
  );
}

function SidebarFallback() {
  return (
    <aside className="w-64 border-r border-[#748cab]/20 bg-[#0d1321] p-6 flex flex-col animate-pulse">
      <div className="h-6 w-28 bg-[#3e5c76]/50 rounded mb-8" />
      <nav className="space-y-2 flex-1">
        <div className="h-10 bg-[#3e5c76]/50 rounded" />
        <div className="h-10 bg-[#3e5c76]/50 rounded" />
      </nav>
      <div className="space-y-3">
        <div className="h-10 bg-[#3e5c76]/50 rounded" />
        <div className="h-10 bg-[#3e5c76]/50 rounded" />
      </div>
    </aside>
  );
}
