"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Home, Settings, LogOut, Wallet, MessageCircle } from "lucide-react";
import { useUser } from "@stackframe/stack";

export default function DashboardSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const user = useUser();

  const navigation = [
    { name: "Dashboard", href: "/dashboard", icon: Home },
    { name: "Settings", href: "/dashboard/settings", icon: Settings },
    { name: "Support", href: "https://t.me/mininghelium1", icon: MessageCircle, external: true },
  ];

  return (
    <aside className="w-64 border-r border-[#748cab]/20 bg-[#0d1321] p-6 flex flex-col">
      {/* Logo/Brand */}
      <div className="flex items-center gap-2 mb-8">
        <div className="w-8 h-8 bg-gradient-to-br from-[#748cab] to-[#3e5c76] rounded-lg flex items-center justify-center">
          <Wallet className="h-5 w-5 text-[#f0ebd8]" />
        </div>
        <span className="font-bold text-lg text-[#f0ebd8]">AutoSend</span>
      </div>

      {/* Navigation */}
      <nav className="space-y-2 flex-1">
        {navigation.map((item) => {
          const Icon = item.icon;
          const isExternal = Boolean(item.external);
          const isActive = !isExternal && pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2 rounded-md transition-all ${
                isActive
                  ? "bg-gradient-to-r from-[#748cab] to-[#3e5c76] text-[#f0ebd8] shadow-lg"
                  : "text-[#748cab] hover:bg-[#1d2d44] hover:text-[#f0ebd8]"
              }`}
              target={isExternal ? "_blank" : undefined}
              rel={isExternal ? "noopener noreferrer" : undefined}
            >
              <Icon className="h-5 w-5" />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <Separator className="my-4 bg-[#748cab]/20" />

      {/* User Profile */}
      <div className="space-y-4">
        <div className="px-3 py-2 bg-[#1d2d44]/50 rounded-lg border border-[#748cab]/20">
          <p className="text-sm font-medium text-[#f0ebd8]">{user?.displayName || "User"}</p>
          <p className="text-xs text-[#748cab] truncate">
            {user?.primaryEmail ?? ""}
          </p>
        </div>
        <Button
          variant="outline"
          className="w-full justify-start border-[#748cab]/50 text-[#748cab] hover:bg-[#748cab]/10 hover:text-[#f0ebd8]"
          onClick={async () => {
            await user?.signOut();
            router.push("/");
          }}
          disabled={!user}
        >
          <LogOut className="h-4 w-4 mr-2" />
          Sign Out
        </Button>
      </div>
    </aside>
  );
}
