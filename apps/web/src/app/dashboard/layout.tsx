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
    <div className="min-h-screen flex">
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
    <aside className="w-64 border-r bg-muted/40 p-6 flex flex-col animate-pulse">
      <div className="h-6 w-28 bg-muted rounded mb-8" />
      <nav className="space-y-2 flex-1">
        <div className="h-10 bg-muted rounded" />
        <div className="h-10 bg-muted rounded" />
      </nav>
      <div className="space-y-3">
        <div className="h-10 bg-muted rounded" />
        <div className="h-10 bg-muted rounded" />
      </div>
    </aside>
  );
}
