"use client";

import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PRICING } from "@/lib/pricing";
import { stackUrls } from "@/stack-urls";
import { Zap, Shield, Target, Lock } from "lucide-react";
import { useUser } from "@stackframe/stack";

export default function Home() {
  const user = useUser();
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0d1321] via-[#1d2d44] to-[#3e5c76]">
      {/* Navigation */}
      <nav className="border-b border-[#748cab]/20 bg-[#0d1321]/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-[#748cab] to-[#3e5c76] rounded-lg flex items-center justify-center">
              <Zap className="h-5 w-5 text-[#f0ebd8]" />
            </div>
            <span className="font-bold text-xl text-[#f0ebd8]">AutoSend</span>
          </div>
          <div className="flex gap-4">
            {user ? (
              <Link
                href="/dashboard"
                className="bg-gradient-to-r from-[#748cab] to-[#3e5c76] text-[#f0ebd8] px-6 py-2 rounded-lg font-semibold hover:opacity-90 transition shadow-lg"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href={stackUrls.signIn}
                  className="text-[#748cab] hover:text-[#f0ebd8] transition px-4 py-2"
                >
                  Sign In
                </Link>
                <Link
                  href={stackUrls.signUp}
                  className="bg-gradient-to-r from-[#748cab] to-[#3e5c76] text-[#f0ebd8] px-6 py-2 rounded-lg font-semibold hover:opacity-90 transition shadow-lg"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="container mx-auto px-4 pt-20 pb-32">
        <div className="text-center space-y-8 mb-20">
          <div className="inline-block">
            <div className="bg-gradient-to-r from-[#748cab]/20 to-[#3e5c76]/20 border border-[#748cab]/30 px-4 py-2 rounded-full text-sm font-semibold text-[#748cab] mb-6">
              ⚡ 100% Automated • Real-Time Transfers • Enterprise Security
            </div>
          </div>

          <h1 className="text-6xl md:text-7xl font-extrabold text-[#f0ebd8] leading-tight">
            Protect Your
            <span className="block bg-gradient-to-r from-[#748cab] via-[#3e5c76] to-[#748cab] bg-clip-text text-transparent">
              Compromised Wallets
            </span>
          </h1>

          <p className="text-xl md:text-2xl text-[#748cab] max-w-3xl mx-auto leading-relaxed">
            Instantly transfer funds from compromised wallets before hackers can.
            <span className="block mt-2 text-[#f0ebd8]">Real-time detection. Lightning-fast transfers. Save your assets.</span>
          </p>


          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-8">
            <Link
              href={user ? "/dashboard" : stackUrls.signUp}
              className="group relative inline-flex items-center justify-center px-8 py-4 text-lg font-bold text-[#0d1321] bg-gradient-to-r from-[#f0ebd8] to-[#748cab] rounded-lg overflow-hidden transition-all hover:scale-105 shadow-2xl hover:shadow-[#748cab]/50"
            >
              <span className="relative z-10">{user ? "Go to Dashboard →" : "Start Free Trial →"}</span>
              <div className="absolute inset-0 bg-gradient-to-r from-[#748cab] to-[#f0ebd8] opacity-0 group-hover:opacity-100 transition-opacity"></div>
            </Link>
            {!user && (
              <Link
                href="#pricing"
                className="inline-flex items-center justify-center px-8 py-4 text-lg font-semibold text-[#f0ebd8] border-2 border-[#748cab] rounded-lg hover:bg-[#748cab]/10 transition"
              >
                View Pricing
              </Link>
            )}
          </div>

          <p className="text-sm text-[#748cab] pt-4">
            ✓ No credit card required  ✓ 3% fee only when you transfer  ✓ Cancel anytime
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-6 mb-20">
          <Card className="bg-[#1d2d44]/50 border-[#748cab]/20 backdrop-blur-sm hover:border-[#748cab]/50 transition-all hover:scale-105">
            <CardHeader>
              <div className="w-12 h-12 bg-gradient-to-br from-[#748cab] to-[#3e5c76] rounded-lg flex items-center justify-center mb-4">
                <Zap className="h-6 w-6 text-[#f0ebd8]" />
              </div>
              <CardTitle className="text-[#f0ebd8]">Instant Detection</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-[#748cab]">
                Dual WebSocket + polling monitors compromised wallets 24/7. Detects incoming funds in seconds and transfers before hackers can react.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-[#1d2d44]/50 border-[#748cab]/20 backdrop-blur-sm hover:border-[#748cab]/50 transition-all hover:scale-105">
            <CardHeader>
              <div className="w-12 h-12 bg-gradient-to-br from-[#748cab] to-[#3e5c76] rounded-lg flex items-center justify-center mb-4">
                <Shield className="h-6 w-6 text-[#f0ebd8]" />
              </div>
              <CardTitle className="text-[#f0ebd8]">Bank-Grade Security</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-[#748cab]">
                AES-256-GCM encryption for private keys. SOC 2 compliant infrastructure. Your keys never leave our servers unencrypted.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-[#1d2d44]/50 border-[#748cab]/20 backdrop-blur-sm hover:border-[#748cab]/50 transition-all hover:scale-105">
            <CardHeader>
              <div className="w-12 h-12 bg-gradient-to-br from-[#748cab] to-[#3e5c76] rounded-lg flex items-center justify-center mb-4">
                <Target className="h-6 w-6 text-[#f0ebd8]" />
              </div>
              <CardTitle className="text-[#f0ebd8]">Rescue Your Assets</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-[#748cab]">
                Auto-transfer SOL, USDC, and NFTs from compromised wallets to your secure main wallet. Save your assets before hackers drain them.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* How It Works */}
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-[#f0ebd8] mb-4">How It Works</h2>
          <p className="text-xl text-[#748cab] mb-12">Get started in 3 simple steps</p>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-gradient-to-br from-[#748cab] to-[#3e5c76] rounded-full flex items-center justify-center mx-auto text-2xl font-bold text-[#f0ebd8]">
                1
              </div>
              <h3 className="text-xl font-semibold text-[#f0ebd8]">Add Compromised Wallet</h3>
              <p className="text-[#748cab]">Import your compromised wallet&apos;s private key. Bank-grade AES-256 encryption keeps it secure.</p>
            </div>

            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-gradient-to-br from-[#748cab] to-[#3e5c76] rounded-full flex items-center justify-center mx-auto text-2xl font-bold text-[#f0ebd8]">
                2
              </div>
              <h3 className="text-xl font-semibold text-[#f0ebd8]">Set Safe Destination</h3>
              <p className="text-[#748cab]">Enter your secure wallet address where rescued funds will be sent instantly.</p>
            </div>

            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-gradient-to-br from-[#748cab] to-[#3e5c76] rounded-full flex items-center justify-center mx-auto text-2xl font-bold text-[#f0ebd8]">
                3
              </div>
              <h3 className="text-xl font-semibold text-[#f0ebd8]">Funds Auto-Rescued</h3>
              <p className="text-[#748cab]">As soon as funds hit the compromised wallet, they&apos;re instantly transferred to safety. Beat the hackers.</p>
            </div>
          </div>
        </div>

        {/* Pricing Section */}
        <div id="pricing" className="text-center mb-12 pt-20">
          <h2 className="text-4xl md:text-5xl font-bold text-[#f0ebd8] mb-4">Simple Pricing</h2>
          <p className="text-xl text-[#748cab]">
            Pay only when we transfer your funds. No subscriptions. No hidden fees.
          </p>
        </div>

        <div className="max-w-2xl mx-auto">
          <Card className="bg-gradient-to-br from-[#1d2d44] to-[#3e5c76] border-2 border-[#748cab]/50 shadow-2xl">
            <CardHeader className="text-center pb-8">
              <div className="inline-block bg-gradient-to-r from-[#f0ebd8] to-[#748cab] text-[#0d1321] px-4 py-1 rounded-full text-sm font-bold mb-4">
                ⚡ BEST VALUE
              </div>
              <CardTitle className="text-4xl text-[#f0ebd8]">{PRICING.free.label}</CardTitle>
              <CardDescription className="text-3xl font-bold text-[#f0ebd8] mt-4">
                {PRICING.free.feePercentage}% Per Transfer
              </CardDescription>
              <p className="text-[#748cab] mt-2 text-lg">
                Only charged when funds are successfully moved
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-[#0d1321]/50 p-6 rounded-lg border border-[#748cab]/20">
                <h3 className="font-semibold mb-4 text-[#f0ebd8]">💰 Pricing Example:</h3>
                <div className="space-y-3 text-sm text-[#748cab]">
                  <div className="flex justify-between items-center">
                    <span>Transfer 10 SOL →</span>
                    <span className="text-[#f0ebd8] font-semibold">You receive: 9.7 SOL</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Our fee:</span>
                    <span className="text-[#748cab]">0.3 SOL (3%)</span>
                  </div>
                  <div className="border-t border-[#748cab]/20 pt-3 mt-3">
                    <p className="text-[#f0ebd8]">✓ Same 3% for USDC transfers</p>
                    <p className="text-green-400 font-semibold">✓ NFTs transferred FREE (no fee)</p>
                  </div>
                </div>
              </div>

              <ul className="space-y-3">
                {PRICING.free.features.map((feature, i) => (
                  <li key={i} className="flex items-center gap-3 text-[#748cab]">
                    <div className="w-5 h-5 bg-green-500/20 rounded-full flex items-center justify-center">
                      <span className="text-green-400 text-sm">✓</span>
                    </div>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <div className="bg-gradient-to-r from-[#748cab]/20 to-[#3e5c76]/20 p-6 rounded-lg border-2 border-[#748cab]/30">
                <Link
                  href={user ? "/dashboard" : stackUrls.signUp}
                  className="inline-flex w-full items-center justify-center rounded-lg bg-gradient-to-r from-[#f0ebd8] to-[#748cab] text-[#0d1321] px-8 py-4 text-lg font-bold transition hover:scale-105 shadow-lg"
                >
                  {user ? "🚀 Go to Dashboard" : "🚀 Start Automating Now"}
                </Link>
                <p className="text-xs text-center text-[#748cab] mt-4">
                  ✓ No credit card  ✓ Setup in 5 minutes  ✓ Cancel anytime
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Final CTA */}
      <div className="bg-gradient-to-r from-[#1d2d44] to-[#3e5c76] py-20">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl md:text-5xl font-bold text-[#f0ebd8] mb-6">
            Don&apos;t Let Hackers Win
          </h2>
          <p className="text-xl text-[#748cab] mb-8 max-w-2xl mx-auto">
            Join Solana users who rescued their assets from compromised wallets using AutoSend. Act fast before it&apos;s too late.
          </p>
          <Link
            href={user ? "/dashboard" : stackUrls.signUp}
            className="inline-flex items-center justify-center px-10 py-5 text-xl font-bold text-[#0d1321] bg-gradient-to-r from-[#f0ebd8] to-[#748cab] rounded-lg hover:scale-105 transition shadow-2xl"
          >
            {user ? "Go to Dashboard →" : "Get Started Free →"}
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-[#748cab]/20 py-12 bg-[#0d1321]">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-gradient-to-br from-[#748cab] to-[#3e5c76] rounded-lg flex items-center justify-center">
                  <Zap className="h-5 w-5 text-[#f0ebd8]" />
                </div>
                <span className="font-bold text-xl text-[#f0ebd8]">AutoSend</span>
              </div>
              <p className="text-sm text-[#748cab]">
                Automated Solana wallet management made simple.
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-[#f0ebd8] mb-3">Product</h4>
              <ul className="space-y-2 text-sm text-[#748cab]">
                <li><Link href="#pricing" className="hover:text-[#f0ebd8] transition">Pricing</Link></li>
                <li><Link href={stackUrls.signUp} className="hover:text-[#f0ebd8] transition">Sign Up</Link></li>
                <li><Link href={stackUrls.signIn} className="hover:text-[#f0ebd8] transition">Sign In</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-[#f0ebd8] mb-3">Support</h4>
              <ul className="space-y-2 text-sm text-[#748cab]">
                <li><a href="https://t.me/mininghelium1" target="_blank" rel="noopener noreferrer" className="hover:text-[#f0ebd8] transition">Telegram Support</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-[#f0ebd8] mb-3">Security</h4>
              <ul className="space-y-2 text-sm text-[#748cab]">
                <li className="flex items-center gap-2">
                  <Lock className="h-4 w-4" />
                  <span>AES-256-GCM Encryption</span>
                </li>
                <li className="flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  <span>SOC 2 Compliant</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-[#748cab]/20 pt-8 text-center text-sm text-[#748cab]">
            <p>&copy; 2025 AutoSend. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
