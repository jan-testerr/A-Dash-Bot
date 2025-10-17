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
    <aside className="w-64 border-r bg-muted/40 p-6 flex flex-col">
      {/* Logo/Brand */}
      <div className="flex items-center gap-2 mb-8">
        <Wallet className="h-6 w-6" />
        <span className="font-bold text-lg">AutoSend</span>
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
              className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-muted"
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

      <Separator className="my-4" />

      {/* User Profile */}
      <div className="space-y-4">
        <div className="px-3 py-2">
          <p className="text-sm font-medium">{user?.displayName || "User"}</p>
          <p className="text-xs text-muted-foreground truncate">
            {user?.primaryEmail ?? ""}
          </p>
        </div>
        <Button
          variant="outline"
          className="w-full justify-start"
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
