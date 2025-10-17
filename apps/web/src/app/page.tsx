import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PRICING } from "@/lib/pricing";
import { stackUrls } from "@/stack-urls";

export default function Home() {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-20">
        <div className="text-center space-y-8 mb-16">
          <h1 className="text-5xl font-bold">
            Automate Your Solana Wallet Transfers
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Automatically monitor and consolidate funds from multiple wallets. 
            Real-time detection, instant transfers, zero hassle.
          </p>
          
          {/* Highlighted CTA Box */}
          <div className="max-w-md mx-auto mt-8">
            <Card className="border-2 border-accent shadow-2xl bg-gradient-to-br from-accent/10 via-primary/20 to-accent/10 backdrop-blur">
              <CardContent className="pt-6 space-y-4">
                <div className="inline-block bg-accent text-accent-foreground px-4 py-1 rounded-full text-sm font-semibold mb-2">
                  ⚡ START FREE TODAY
                </div>
                <p className="text-sm text-muted-foreground">
                  No credit card • No subscription • Pay only 3% when funds transfer
                </p>
                <Link
                  href={stackUrls.signUp}
                  className="inline-flex w-full items-center justify-center rounded-lg bg-accent text-accent-foreground px-8 py-4 text-lg font-bold transition hover:bg-accent/90 hover:scale-105 shadow-lg"
                >
                  Sign Up Now →
                </Link>
                <Link
                  href={stackUrls.signIn}
                  className="inline-flex w-full items-center justify-center text-sm text-muted-foreground hover:text-accent transition"
                >
                  Already have an account? Sign In
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-6 mb-20">
          <Card>
            <CardHeader>
              <CardTitle>⚡ Real-Time Monitoring</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                WebSocket-based monitoring detects new transactions instantly. 
                Dual-mode with polling fallback ensures nothing is missed.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>🔐 Secure & Encrypted</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Private keys encrypted with AES-256-GCM. Your keys never leave 
                our servers unencrypted.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>🎯 Smart Transfers</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Configure thresholds and maintain balances. Auto-transfer SOL, 
                USDC, and NFTs to your main wallet.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Pricing */}
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold mb-4">Simple, Usage-Based Pricing</h2>
          <p className="text-xl text-muted-foreground">
            No subscriptions. No upfront costs. Pay only 3% when funds are transferred.
          </p>
        </div>

        <div className="max-w-2xl mx-auto">
          <Card className="border-2 border-accent shadow-2xl bg-gradient-to-br from-card to-primary/50">
            <CardHeader className="text-center pb-8">
              <div className="text-sm bg-accent text-accent-foreground px-3 py-1 rounded-full w-fit mx-auto mb-4">
                BEST VALUE
              </div>
              <CardTitle className="text-3xl">{PRICING.free.label}</CardTitle>
              <CardDescription className="text-2xl font-bold text-foreground mt-4">
                {PRICING.free.feePercentage}% Fee Per Transfer
              </CardDescription>
              <p className="text-muted-foreground mt-2">
                Only pay when we move your funds
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-muted/50 p-6 rounded-lg">
                <h3 className="font-semibold mb-3">How It Works:</h3>
                <div className="space-y-2 text-sm">
                  <p>• When we transfer <strong>1 SOL</strong> to your wallet:</p>
                  <p className="ml-4">→ You receive: <strong>0.97 SOL</strong></p>
                  <p className="ml-4">→ Our fee: <strong>0.03 SOL</strong> (3%)</p>
                  <p className="mt-4">• Same 3% applies to <strong>USDC</strong> transfers</p>
                  <p className="mt-2">• <strong>NFTs</strong> are transferred <span className="text-green-500 font-semibold">FREE</span> (no fee)</p>
                  <p className="mt-4 text-xs text-muted-foreground">
                    * NFTs cannot be split, so we don&apos;t charge a percentage
                  </p>
                </div>
              </div>

              <ul className="space-y-3">
                {PRICING.free.features.map((feature, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <span className="text-green-500 text-xl">✓</span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <div className="bg-gradient-to-r from-accent/20 via-accent/10 to-accent/20 p-6 rounded-lg border-2 border-accent/50">
                <Link 
                  href={stackUrls.signUp}
                  className="inline-flex w-full items-center justify-center rounded-lg bg-accent text-accent-foreground px-6 py-3 text-lg font-bold transition hover:bg-accent/90 hover:scale-105"
                >
                  🚀 Get Started Now
                </Link>
                <p className="text-xs text-center text-muted-foreground mt-4">
                  No credit card required • Cancel anytime • No hidden fees
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-accent/30 py-8 bg-gradient-to-t from-card to-background">
        <div className="container mx-auto px-4 text-center text-muted-foreground">
          <p>Solana Wallet Auto-Transfer © 2025</p>
        </div>
      </footer>
    </div>
  );
}
