"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Save, AlertCircle, CheckCircle2, Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";

const settingsSchema = z.object({
  mainWallet: z.string().min(32, "Invalid Solana address"),
  walletSecretKeys: z.string().min(1, "At least one wallet key is required"),
  solKeepAmount: z.number().min(0.01).max(10),
  usdcKeepAmount: z.number().min(0).max(1000),
  autoTransferNfts: z.boolean(),
  rpcUrl: z.string().url("Invalid RPC URL"),
  websocketUrl: z.string().url("Invalid WebSocket URL"),
  rpcBackupUrls: z.string().optional(),
  websocketBackupUrls: z.string().optional(),
  customTokenMints: z.string().optional(),
  monitoringMode: z.enum(["dual", "hybrid", "websocket", "polling"]),
  pollIntervalMs: z.number().min(1000).max(60000),
  commitment: z.enum(["processed", "confirmed", "finalized"]),
  maxRetries: z.number().min(1).max(10),
  retryBackoffMs: z.number().min(0).max(10000),
});

type SettingsForm = z.infer<typeof settingsSchema>;

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [parsedWallets, setParsedWallets] = useState<string[]>([]);
  const [currentFeePercentage, setCurrentFeePercentage] = useState(0.03);
  
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<SettingsForm>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      mainWallet: "",
      walletSecretKeys: "",
      solKeepAmount: 0.06,
      usdcKeepAmount: 5,
      autoTransferNfts: true,
      rpcUrl: "https://solana-rpc.publicnode.com",
      websocketUrl: "wss://solana-rpc.publicnode.com",
      rpcBackupUrls: "",
      websocketBackupUrls: "",
      customTokenMints: "",
      monitoringMode: "dual",
      pollIntervalMs: 3000,
      commitment: "confirmed",
      maxRetries: 3,
      retryBackoffMs: 2000,
    },
  });

  const watchedKeys = watch("walletSecretKeys");

  useEffect(() => {
    fetchSettings();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Parse wallet keys to show public keys
    if (watchedKeys) {
      const keys = watchedKeys.split(/[\n,]/).map(k => k.trim()).filter(Boolean);
      setParsedWallets(keys.slice(0, 10)); // Show first 10
    } else {
      setParsedWallets([]);
    }
  }, [watchedKeys]);

  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/settings");
      if (res.ok) {
        const data = await res.json();
        // Populate form with existing settings
        const { feePercentage, ...formValues } = data;
        Object.entries(formValues).forEach(([key, value]) => {
          if (key in settingsSchema.shape) {
            setValue(key as keyof SettingsForm, value as SettingsForm[keyof SettingsForm]);
          }
        });
        if (typeof feePercentage === "number") {
          setCurrentFeePercentage(feePercentage);
        }
      }
    } catch (error) {
      console.error("Failed to fetch settings:", error);
      toast.error("Failed to load settings");
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: SettingsForm) => {
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (res.ok) {
        toast.success("Settings saved successfully!");
      } else {
        const error = await res.json();
        toast.error(error.message || "Failed to save settings");
      }
    } catch (error) {
      console.error("Failed to save settings:", error);
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="bg-gradient-to-r from-[#1d2d44] to-[#3e5c76] p-8 rounded-lg border border-[#748cab]/20">
        <h1 className="text-4xl font-bold text-[#f0ebd8]">Settings</h1>
        <p className="text-[#748cab] mt-2">
          Configure your wallet monitoring and transfer settings
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Wallet Configuration */}
        <Card className="bg-[#1d2d44]/50 border-[#748cab]/30 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-[#f0ebd8]">Wallet Configuration</CardTitle>
            <CardDescription className="text-[#748cab]">
              Set up your destination wallet and monitored wallets
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Main Wallet */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label htmlFor="mainWallet" className="text-[#f0ebd8]">Main Wallet Address</Label>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <Info className="h-4 w-4 text-muted-foreground" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs">
                        Your destination wallet where all excess funds will be transferred.
                        This should be a Solana public key you control.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <Input
                id="mainWallet"
                placeholder="Enter Solana public key"
                {...register("mainWallet")}
              />
              {errors.mainWallet && (
                <p className="text-sm text-red-500">{errors.mainWallet.message}</p>
              )}
            </div>

            {/* Monitored Wallets */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label htmlFor="walletSecretKeys" className="text-[#f0ebd8]">Monitored Wallet Private Keys</Label>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <Info className="h-4 w-4 text-muted-foreground" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs">
                        Private keys of wallets to monitor. Enter one per line or comma-separated.
                        Supports Base58, Base64, or JSON array format. Keys are encrypted before storage.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <Textarea
                id="walletSecretKeys"
                placeholder="Enter private keys (one per line or comma-separated)"
                rows={5}
                {...register("walletSecretKeys")}
              />
              {errors.walletSecretKeys && (
                <p className="text-sm text-red-500">{errors.walletSecretKeys.message}</p>
              )}
              {parsedWallets.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {parsedWallets.map((_, idx) => (
                    <Badge key={idx} variant="secondary">
                      Wallet #{idx + 1}
                    </Badge>
                  ))}
                  {parsedWallets.length >= 10 && (
                    <Badge variant="outline">+ more...</Badge>
                  )}
                </div>
              )}
            </div>

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Private keys are encrypted using AES-256-GCM before being stored in the database.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>

        {/* Transfer Thresholds */}
        <Card className="bg-[#1d2d44]/50 border-[#748cab]/30 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-[#f0ebd8]">Transfer Thresholds</CardTitle>
            <CardDescription className="text-[#748cab]">
              Configure minimum balances to maintain in monitored wallets
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="solKeepAmount" className="text-[#f0ebd8]">SOL Keep Amount</Label>
                <Input
                  id="solKeepAmount"
                  type="number"
                  step="0.01"
                  {...register("solKeepAmount", { valueAsNumber: true })}
                />
                <p className="text-xs text-muted-foreground">
                  Minimum SOL to keep (recommended: 0.06 for transaction fees)
                </p>
                {errors.solKeepAmount && (
                  <p className="text-sm text-red-500">{errors.solKeepAmount.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="usdcKeepAmount" className="text-[#f0ebd8]">USDC Keep Amount</Label>
                <Input
                  id="usdcKeepAmount"
                  type="number"
                  step="0.1"
                  {...register("usdcKeepAmount", { valueAsNumber: true })}
                />
                <p className="text-xs text-muted-foreground">
                  Minimum USDC to keep in each wallet
                </p>
                {errors.usdcKeepAmount && (
                  <p className="text-sm text-red-500">{errors.usdcKeepAmount.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label className="text-[#f0ebd8]">Fee Percentage</Label>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <Info className="h-4 w-4 text-muted-foreground" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs">
                        Service fee applied to this account. Managed by administrators.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <div className="text-sm font-semibold">{(currentFeePercentage * 100).toFixed(2)}%</div>
              <p className="text-xs text-muted-foreground">
                Need a different rate? Contact support to request a change.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label htmlFor="customTokenMints" className="text-[#f0ebd8]">Custom Token Mints (optional)</Label>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <Info className="h-4 w-4 text-muted-foreground" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs">
                        Add additional SPL token mint addresses (one per line or comma-separated).
                        These will be swept alongside SOL and USDC.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <Textarea
                id="customTokenMints"
                placeholder="Enter token mint addresses"
                rows={3}
                {...register("customTokenMints")}
              />
              <p className="text-xs text-muted-foreground">
                Example: So11111111111111111111111111111111111111112 (WSOL), Es9vMFrzaCER1B1Lr67pE7vVTNvuBNHWDu1DyaGJ5vY (USDT)
              </p>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="autoTransferNfts" className="text-[#f0ebd8]">Auto-Transfer NFTs</Label>
                <p className="text-sm text-muted-foreground">
                  Automatically transfer NFTs to main wallet (FREE - no 3% fee)
                </p>
              </div>
              <Switch
                id="autoTransferNfts"
                {...register("autoTransferNfts")}
                checked={watch("autoTransferNfts")}
                onCheckedChange={(checked) => setValue("autoTransferNfts", checked)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Advanced Settings */}
        <Accordion type="single" collapsible className="bg-[#1d2d44]/50 border-[#748cab]/30 rounded-lg backdrop-blur-sm">
          <AccordionItem value="advanced" className="border-none">
            <AccordionTrigger className="px-6 text-[#f0ebd8] hover:text-[#748cab]">
              <CardTitle className="text-base text-[#f0ebd8]">Advanced Settings</CardTitle>
            </AccordionTrigger>
            <AccordionContent className="px-6 pb-6 space-y-4 text-[#748cab]">
              {/* RPC Settings */}
              <div className="space-y-4">
                <h4 className="font-medium text-[#f0ebd8]">RPC Configuration</h4>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="rpcUrl" className="text-[#f0ebd8]">Primary RPC URL</Label>
                    <Input
                      id="rpcUrl"
                      placeholder="https://solana-rpc.publicnode.com"
                      {...register("rpcUrl")}
                    />
                    {errors.rpcUrl && (
                      <p className="text-sm text-red-500">{errors.rpcUrl.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="websocketUrl" className="text-[#f0ebd8]">Primary WebSocket URL</Label>
                    <Input
                      id="websocketUrl"
                      placeholder="wss://solana-rpc.publicnode.com"
                      {...register("websocketUrl")}
                    />
                    {errors.websocketUrl && (
                      <p className="text-sm text-red-500">{errors.websocketUrl.message}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="rpcBackupUrls" className="text-[#f0ebd8]">Backup RPC URLs (optional)</Label>
                  <Textarea
                    id="rpcBackupUrls"
                    placeholder="https://... (one per line)"
                    rows={2}
                    {...register("rpcBackupUrls")}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="websocketBackupUrls" className="text-[#f0ebd8]">Backup WebSocket URLs (optional)</Label>
                  <Textarea
                    id="websocketBackupUrls"
                    placeholder="wss://... (one per line)"
                    rows={2}
                    {...register("websocketBackupUrls")}
                  />
                </div>
              </div>

              {/* Monitoring Mode */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Label htmlFor="monitoringMode" className="text-[#f0ebd8]">Monitoring Mode</Label>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="h-4 w-4 text-muted-foreground" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs space-y-2">
                        <p><strong>Dual:</strong> Runs two WebSockets plus polling for maximum redundancy.</p>
                        <p><strong>Hybrid:</strong> Single WebSocket with polling fallback to reduce load.</p>
                        <p><strong>WebSocket:</strong> Real-time detection via WebSocket only.</p>
                        <p><strong>Polling:</strong> Periodic RPC checks only (use if WebSockets unavailable).</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <Select
                  value={watch("monitoringMode")}
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  onValueChange={(value) => setValue("monitoringMode", value as any)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="dual">Dual (2x WebSocket + Polling)</SelectItem>
                    <SelectItem value="hybrid">Hybrid (WebSocket + Polling)</SelectItem>
                    <SelectItem value="websocket">WebSocket Only</SelectItem>
                    <SelectItem value="polling">Polling Only</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Dual mode provides maximum security with redundant monitoring
                </p>
              </div>

              {/* Poll Interval */}
              <div className="space-y-2">
                <Label htmlFor="pollIntervalMs" className="text-[#f0ebd8]">Poll Interval (ms)</Label>
                <Input
                  id="pollIntervalMs"
                  type="number"
                  step="100"
                  {...register("pollIntervalMs", { valueAsNumber: true })}
                />
                <p className="text-xs text-muted-foreground">
                  3000ms (3 seconds) recommended for security
                </p>
                {errors.pollIntervalMs && (
                  <p className="text-sm text-red-500">{errors.pollIntervalMs.message}</p>
                )}
              </div>

              {/* Commitment Level */}
              <div className="space-y-2">
                <Label htmlFor="commitment" className="text-[#f0ebd8]">Commitment Level</Label>
                <Select
                  value={watch("commitment")}
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  onValueChange={(value) => setValue("commitment", value as any)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="processed">Processed</SelectItem>
                    <SelectItem value="confirmed">Confirmed</SelectItem>
                    <SelectItem value="finalized">Finalized</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Retry Settings */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="maxRetries" className="text-[#f0ebd8]">Max Retries</Label>
                  <Input
                    id="maxRetries"
                    type="number"
                    {...register("maxRetries", { valueAsNumber: true })}
                  />
                  {errors.maxRetries && (
                    <p className="text-sm text-red-500">{errors.maxRetries.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="retryBackoffMs" className="text-[#f0ebd8]">Retry Backoff (ms)</Label>
                  <Input
                    id="retryBackoffMs"
                    type="number"
                    {...register("retryBackoffMs", { valueAsNumber: true })}
                  />
                  {errors.retryBackoffMs && (
                    <p className="text-sm text-red-500">{errors.retryBackoffMs.message}</p>
                  )}
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>

        {/* Save Button */}
        <div className="flex items-center justify-between">
          <Button type="submit" size="lg" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Settings
              </>
            )}
          </Button>

          <Alert className="max-w-md">
            <CheckCircle2 className="h-4 w-4" />
            <AlertDescription>
              Changes will take effect on the next monitoring cycle
            </AlertDescription>
          </Alert>
        </div>
      </form>
    </div>
  );
}
