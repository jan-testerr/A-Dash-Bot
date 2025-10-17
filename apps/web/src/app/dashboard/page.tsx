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
      <div>
        <h1 className="text-4xl font-bold">
          Dashboard
        </h1>
        <p className="text-muted-foreground mt-2">
          Monitor and manage your Solana wallet auto-transfers
        </p>
      </div>

      {/* Service Status Card */}
      <Card className="border-2">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Service Status</CardTitle>
              <CardDescription>
                Control your wallet monitoring service
              </CardDescription>
            </div>
            <Badge variant={monitorStatus.isActive ? "default" : "secondary"}>
              {monitorStatus.isActive ? "Active" : "Inactive"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="service-toggle" className="text-base">
                Monitoring Service
              </Label>
              <p className="text-sm text-muted-foreground">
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
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Last run: {new Date(monitorStatus.lastRunAt).toLocaleString()}
            </p>
          )}

          {monitorStatus.walletCount === 0 && (
            <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg">
              <p className="text-sm text-yellow-800 dark:text-yellow-200">
                ⚠️ No wallets configured yet.{" "}
                <Link href="/dashboard/settings" className="underline font-medium">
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
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Monitored Wallets
            </CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{monitorStatus.walletCount}</div>
            <p className="text-xs text-muted-foreground">
              Active monitoring targets
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Transfers
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {transfersLoading
                ? "…"
                : transferSummary.totalTransfers.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Transfers executed with this account
            </p>
          </CardContent>
        </Card>

      </div>

      {/* Recent Transfers */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Transfers</CardTitle>
          <CardDescription>Latest activity from your automated sweeps</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {transfersLoading && (
            <div className="space-y-3">
              <div className="h-14 rounded-md bg-muted animate-pulse" />
              <div className="h-14 rounded-md bg-muted animate-pulse" />
              <div className="h-14 rounded-md bg-muted animate-pulse" />
            </div>
          )}

          {!transfersLoading && transferError && (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              {transferError}
            </div>
          )}

          {!transfersLoading &&
            !transferError &&
            transferSummary.recentTransfers.length === 0 && (
              <p className="text-sm text-muted-foreground">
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
                    className="flex flex-col gap-3 rounded-lg border p-3 md:flex-row md:items-center md:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold">
                          {transfer.amount} {transfer.tokenType.toUpperCase()}
                        </p>
                        <Badge
                          variant={
                            transfer.status === "success"
                              ? "default"
                              : transfer.status === "pending"
                              ? "secondary"
                              : "destructive"
                          }
                        >
                          {transfer.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {new Date(transfer.createdAt).toLocaleString()}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {shortenAddress(transfer.fromWallet)} →{" "}
                        {shortenAddress(transfer.toWallet)}
                      </p>
                      {transfer.signature && (
                        <a
                          href={`https://solscan.io/tx/${transfer.signature}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-primary hover:underline"
                        >
                          View on Solscan
                        </a>
                      )}
                      {transfer.errorMsg && (
                        <p className="text-xs text-destructive">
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
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common tasks and settings</CardDescription>
        </CardHeader>
        <CardContent className="flex gap-4">
          <Button asChild>
            <Link href="/dashboard/settings">
              <Settings className="h-4 w-4 mr-2" />
              Configure Settings
            </Link>
          </Button>
          <Button variant="outline" asChild>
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
