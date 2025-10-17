# Quick Start Guide

## Setup (5 minutes)

### Step 1: Install & Configure
```bash
npm install
copy .env.example .env
```

Open `.env` and fill in:
- **MAIN_WALLET** - Your main wallet public key (where funds consolidate)
- **WALLET_SECRET_KEYS** - Private keys from wallets to sweep (one per line, wrapped in quotes)
- **SOL_KEEP_AMOUNT** - How much SOL to leave in each wallet (e.g., `0.06`)
- **USDC_KEEP_AMOUNT** - How much USDC to leave in each wallet (e.g., `5`)

Example `.env`:
```
MAIN_WALLET=your_main_wallet_public_key_here
WALLET_SECRET_KEYS="key1
key2
key3"
SOL_KEEP_AMOUNT=0.06
USDC_KEEP_AMOUNT=5
POLL_INTERVAL_MS=15000
DRY_RUN=true
LOG_LEVEL=info
```

### Step 2: Test with Dry Run
```bash
npm run dev
```
This simulates transfers without sending real transactions. Check the output to verify everything looks correct.

### Step 3: Run for Real
Once confident, switch `DRY_RUN` to `false` in `.env`, then:
```bash
npm run build
npm start
```

---

## Keep It Running

### Option A: Batch Script (Manual)
Create `start-autosend.bat` in the project folder:
```batch
@echo off
cd /d "%~dp0"
npm start
pause
```
Double-click anytime to start.

### Option B: Windows Task Scheduler (Always-On)
1. Press `Win + R`, type `taskschd.msc`, press Enter
2. Click **Create Task** → Name: "Solana Autosend"
3. **Triggers**: Click "New" → "At startup" → OK
4. **Actions**: Click "New"
   - Program: `C:\Program Files\nodejs\node.exe`
   - Arguments: `npm start`
   - Start in: `C:\Users\fciaf\OneDrive\Desktop\Projects\autosend to other wallet`
5. Click OK & enter Windows password if prompted

The service will now auto-start with your computer and keep running in the background.

---

## Safety Checklist
- ✅ Never commit `.env` to version control (contains private keys)
- ✅ Always test with `DRY_RUN=true` first
- ✅ Set `SOL_KEEP_AMOUNT` high enough to cover gas fees (0.06+)
- ✅ Monitor logs for errors or unexpected behavior
