"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Settings, Wallet, TrendingUp, Clock } from "lucide-react";

interface MonitorStatus {
  isActive: boolean;
  lastRunAt: string | null;
  walletCount: number;
}

interface TransferEntry {
  id: string;
  tokenType: string;
  amount: string;
  status: string;
  signature: string | null;
  fromWallet: string;
  toWallet: string;
  createdAt: string;
  errorMsg: string | null;
}

interface TransferSummary {
  totalTransfers: number;
  recentTransfers: TransferEntry[];
}

export default function DashboardPage() {
  const [monitorStatus, setMonitorStatus] = useState<MonitorStatus>({
    isActive: false,
    lastRunAt: null,
    walletCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [transferSummary, setTransferSummary] = useState<TransferSummary>({
    totalTransfers: 0,
    recentTransfers: [],
  });
  const [transfersLoading, setTransfersLoading] = useState(true);
  const [transferError, setTransferError] = useState<string | null>(null);

  useEffect(() => {
    fetchMonitorStatus();
    fetchTransferSummary();
  }, []);

  const fetchMonitorStatus = async () => {
    try {
      const res = await fetch("/api/monitor/status");
      if (res.ok) {
        const data = await res.json();
        setMonitorStatus(data);
      }
    } catch (error) {
      console.error("Failed to fetch monitor status:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTransferSummary = async () => {
    setTransfersLoading(true);
    try {
      const res = await fetch("/api/transfers?limit=5");
      if (res.ok) {
        const data = await res.json();
        setTransferSummary({
          totalTransfers: data.totalTransfers ?? 0,
          recentTransfers: data.recentTransfers ?? [],
        });
        setTransferError(null);
      } else {
        const errorBody = await res.json().catch(() => null);
        setTransferError(errorBody?.error ?? "Failed to load transfers");
      }
    } catch (error) {
      console.error("Failed to fetch transfers:", error);
      setTransferError("Failed to load transfers");
    } finally {
      setTransfersLoading(false);
    }
  };

  const toggleMonitor = async (enabled: boolean) => {
    try {
      const endpoint = enabled ? "/api/monitor/start" : "/api/monitor/stop";
      const res = await fetch(endpoint, { method: "POST" });
      
      if (res.ok) {
        setMonitorStatus((prev) => ({ ...prev, isActive: enabled }));
      }
    } catch (error) {
      console.error("Failed to toggle monitor:", error);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#1d2d44] to-[#3e5c76] p-8 rounded-lg border border-[#748cab]/20">
        <h1 className="text-4xl font-bold text-[#f0ebd8]">
          Dashboard
        </h1>
        <p className="text-[#748cab] mt-2">
          Monitor and manage your Solana wallet auto-transfers
        </p>
      </div>

      {/* Service Status Card */}
      <Card className="bg-[#1d2d44]/50 border-[#748cab]/30 backdrop-blur-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-[#f0ebd8]">Service Status</CardTitle>
              <CardDescription className="text-[#748cab]">
                Control your wallet monitoring service
              </CardDescription>
            </div>
            <Badge
              variant={monitorStatus.isActive ? "default" : "secondary"}
              className={monitorStatus.isActive ? "bg-green-500/20 text-green-400 border-green-500/30" : "bg-[#3e5c76] text-[#748cab]"}
            >
              {monitorStatus.isActive ? "Active" : "Inactive"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="service-toggle" className="text-base text-[#f0ebd8]">
                Monitoring Service
              </Label>
              <p className="text-sm text-[#748cab]">
                {monitorStatus.isActive
                  ? "Your wallets are being monitored"
                  : "Enable to start monitoring"}
              </p>
            </div>
            <Switch
              id="service-toggle"
              checked={monitorStatus.isActive}
              onCheckedChange={toggleMonitor}
              disabled={loading}
            />
          </div>

          {monitorStatus.lastRunAt && (
            <p className="text-sm text-[#748cab] flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Last run: {new Date(monitorStatus.lastRunAt).toLocaleString()}
            </p>
          )}

          {monitorStatus.walletCount === 0 && (
            <div className="bg-yellow-500/10 border border-yellow-500/30 p-4 rounded-lg">
              <p className="text-sm text-yellow-400">
                ⚠️ No wallets configured yet.{" "}
                <Link href="/dashboard/settings" className="underline font-semibold hover:text-yellow-300">
                  Go to Settings
                </Link>{" "}
                to add wallets.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Stats Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card className="bg-[#1d2d44]/50 border-[#748cab]/30 backdrop-blur-sm hover:border-[#748cab]/50 transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[#f0ebd8]">
              Monitored Wallets
            </CardTitle>
            <div className="w-10 h-10 bg-gradient-to-br from-[#748cab] to-[#3e5c76] rounded-lg flex items-center justify-center">
              <Wallet className="h-5 w-5 text-[#f0ebd8]" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-[#f0ebd8]">{monitorStatus.walletCount}</div>
            <p className="text-xs text-[#748cab] mt-1">
              Active monitoring targets
            </p>
          </CardContent>
        </Card>

        <Card className="bg-[#1d2d44]/50 border-[#748cab]/30 backdrop-blur-sm hover:border-[#748cab]/50 transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[#f0ebd8]">
              Total Transfers
            </CardTitle>
            <div className="w-10 h-10 bg-gradient-to-br from-[#748cab] to-[#3e5c76] rounded-lg flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-[#f0ebd8]" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-[#f0ebd8]">
              {transfersLoading
                ? "…"
                : transferSummary.totalTransfers.toLocaleString()}
            </div>
            <p className="text-xs text-[#748cab] mt-1">
              Transfers executed with this account
            </p>
          </CardContent>
        </Card>

      </div>

      {/* Recent Transfers */}
      <Card className="bg-[#1d2d44]/50 border-[#748cab]/30 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-[#f0ebd8]">Recent Transfers</CardTitle>
          <CardDescription className="text-[#748cab]">Latest activity from your automated sweeps</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {transfersLoading && (
            <div className="space-y-3">
              <div className="h-14 rounded-md bg-[#3e5c76]/30 animate-pulse" />
              <div className="h-14 rounded-md bg-[#3e5c76]/30 animate-pulse" />
              <div className="h-14 rounded-md bg-[#3e5c76]/30 animate-pulse" />
            </div>
          )}

          {!transfersLoading && transferError && (
            <div className="rounded-md border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-400">
              {transferError}
            </div>
          )}

          {!transfersLoading &&
            !transferError &&
            transferSummary.recentTransfers.length === 0 && (
              <p className="text-sm text-[#748cab]">
                No transfers yet. Once the monitor moves funds, the latest activity will appear here.
              </p>
            )}

          {!transfersLoading &&
            !transferError &&
            transferSummary.recentTransfers.length > 0 && (
              <div className="space-y-3">
                {transferSummary.recentTransfers.map((transfer) => (
                  <div
                    key={transfer.id}
                    className="flex flex-col gap-3 rounded-lg border border-[#748cab]/20 bg-[#0d1321]/50 p-4 md:flex-row md:items-center md:justify-between hover:border-[#748cab]/40 transition-all"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-[#f0ebd8]">
                          {transfer.amount} {transfer.tokenType.toUpperCase()}
                        </p>
                        <Badge
                          variant={transfer.status === "success" ? "default" : transfer.status === "pending" ? "secondary" : "destructive"}
                          className={
                            transfer.status === "success"
                              ? "bg-green-500/20 text-green-400 border-green-500/30"
                              : transfer.status === "pending"
                              ? "bg-yellow-500/20 text-yellow-400 border-yellow-500/30"
                              : "bg-red-500/20 text-red-400 border-red-500/30"
                          }
                        >
                          {transfer.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#748cab]">
                        {new Date(transfer.createdAt).toLocaleString()}
                      </p>
                      <p className="text-xs text-[#748cab]">
                        {shortenAddress(transfer.fromWallet)} →{" "}
                        {shortenAddress(transfer.toWallet)}
                      </p>
                      {transfer.signature && (
                        <a
                          href={`https://solscan.io/tx/${transfer.signature}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-[#748cab] hover:text-[#f0ebd8] hover:underline transition"
                        >
                          View on Solscan
                        </a>
                      )}
                      {transfer.errorMsg && (
                        <p className="text-xs text-red-400">
                          {transfer.errorMsg}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card className="bg-[#1d2d44]/50 border-[#748cab]/30 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-[#f0ebd8]">Quick Actions</CardTitle>
          <CardDescription className="text-[#748cab]">Common tasks and settings</CardDescription>
        </CardHeader>
        <CardContent className="flex gap-4">
          <Button asChild className="bg-gradient-to-r from-[#748cab] to-[#3e5c76] text-[#f0ebd8] hover:opacity-90">
            <Link href="/dashboard/settings">
              <Settings className="h-4 w-4 mr-2" />
              Configure Settings
            </Link>
          </Button>
          <Button variant="outline" asChild className="border-[#748cab]/50 text-[#748cab] hover:bg-[#748cab]/10 hover:text-[#f0ebd8]">
            <Link href="/">View Landing Page</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function shortenAddress(address: string) {
  if (address.length <= 10) {
    return address;
  }
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}
