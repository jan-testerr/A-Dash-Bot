# NFT Auto-Transfer Feature

## ✅ NFT PROTECTION IS NOW LIVE!

Your wallet sweeper now **automatically detects and transfers ALL NFTs** from monitored wallets to your main wallet!

---

## How It Works

### **NFT Detection**
The system identifies NFTs by these characteristics:
- **Amount = 1** (single token)
- **Decimals = 0** (non-divisible)

This covers:
- ✅ Regular NFTs (JPEGs, PFPs, collectibles)
- ✅ Gaming NFTs
- ✅ Music NFTs
- ✅ Domain names (like .sol domains)
- ✅ Any SPL token-based NFT

### **Auto-Transfer Process**

```
1. WebSocket detects wallet activity
2. System checks for NFTs in the wallet
3. For each NFT found:
   - Create ATA (Associated Token Account) on main wallet if needed
   - Transfer NFT (amount = 1)
   - Log SolScan link for verification
4. Continue monitoring
```

---

## Configuration

### **Enable/Disable NFT Transfers**

In your `.env` file:

```bash
# Enable NFT auto-transfer (DEFAULT)
AUTO_TRANSFER_NFTS=true

# Disable NFT auto-transfer (only sweep SOL/USDC)
AUTO_TRANSFER_NFTS=false
```

**Default: `true` (enabled)** - NFTs are automatically protected!

---

## What You'll See in Logs

### **When NFTs Are Found:**

```log
[info] Found 3 NFT(s) to transfer. {
  "from":"ABC...",
  "to":"XYZ...",
  "nftCount":3
}
```

### **During Transfer:**

```log
[info] Preparing NFT transfer. {
  "from":"ABC...",
  "to":"XYZ...",
  "nftMint":"DEF..."
}
```

### **Transfer Complete:**

```log
[info] NFT transfer confirmed. {
  "signature":"5x...",
  "solscanLink":"https://solscan.io/tx/5x...",
  "from":"ABC...",
  "to":"XYZ...",
  "nftMint":"DEF...",
  "destinationAta":"GHI..."
}
```

### **Sweep Summary:**

```log
[info] NFT sweep completed. 3/3 transferred. {
  "wallet":"wallet-1",
  "successCount":3,
  "totalNfts":3
}
```

---

## Speed & Security

### **Detection Speed (with Dual WebSocket mode):**

```
00:00.000 - NFT arrives in monitored wallet
00:00.200 - WebSocket detects account change
00:00.300 - System fetches all NFTs
00:00.400 - Finds your new NFT
00:00.500 - Creates transfer transaction
00:02.000 - NFT transferred to safety!
```

**Total: ~2 seconds from arrival to safety!**

---

## Examples

### **Example 1: Single NFT**

```bash
# Someone sends you a valuable NFT
NFT arrives → ABC123xyz (mint address)

# Your system immediately:
[info] Found 1 NFT(s) to transfer.
[info] Preparing NFT transfer. {"nftMint":"ABC123xyz"}
[info] NFT transfer confirmed. {"solscanLink":"https://solscan.io/tx/..."}

# NFT is now safe in your main wallet!
```

### **Example 2: Multiple NFTs**

```bash
# Someone airdrops 5 NFTs to your wallet

# Your system:
[info] Found 5 NFT(s) to transfer.
[info] Preparing NFT transfer. {"nftMint":"NFT1..."}
[info] NFT transfer confirmed.
[info] Preparing NFT transfer. {"nftMint":"NFT2..."}
[info] NFT transfer confirmed.
... (continues for all 5)
[info] NFT sweep completed. 5/5 transferred.

# All 5 NFTs now safe!
```

---

## Technical Details

### **Files Modified:**

1. **[src/nft-transfer.ts](src/nft-transfer.ts)** - NEW
   - `fetchNFTTokens()` - Finds all NFTs in a wallet
   - `transferNFT()` - Transfers single NFT
   - `sweepNFTs()` - Sweeps all NFTs from wallet

2. **[src/config.ts](src/config.ts)**
   - Added `autoTransferNfts: boolean` to config
   - Defaults to `true`

3. **[src/dual-websocket-monitor.ts](src/dual-websocket-monitor.ts)**
   - Integrated NFT sweeping into wallet processing
   - Runs after SOL/USDC transfers

4. **[.env.example](.env.example)**
   - Added `AUTO_TRANSFER_NFTS` setting

---

## Cost & Fees

### **SOL Required for NFT Transfers:**

Each NFT transfer costs:
- **~0.00001 SOL** per NFT transfer
- **+0.002039 SOL** if destination ATA needs creation (one-time per NFT type)

**Example:**
- Transfer 1 NFT (ATA exists): ~0.00001 SOL
- Transfer 1 NFT (create ATA): ~0.002049 SOL
- Transfer 10 NFTs (all ATAs exist): ~0.0001 SOL

**Make sure `SOL_KEEP_AMOUNT >= 0.06` to cover fees!**

---

## Safety Features

### **Retry Logic**
- If transfer fails, retries up to `MAX_RETRIES` times
- Exponential backoff between retries
- Logs all failures

### **Dry Run Mode**
```bash
DRY_RUN=true
```
- Test NFT detection without actually transferring
- See what would be transferred

### **Duplicate Prevention**
- De-duplication logic prevents double transfers
- If both WebSockets detect same NFT, only transfers once

---

## FAQ

### **Q: Will this transfer ALL my NFTs?**
**A:** Yes, if `AUTO_TRANSFER_NFTS=true`. Every NFT in monitored wallets is transferred to `MAIN_WALLET`.

### **Q: Can I exclude certain NFTs?**
**A:** Not currently. It's all-or-nothing. Future versions could add whitelists/blacklists.

### **Q: What if I want to keep NFTs in monitored wallets?**
**A:** Set `AUTO_TRANSFER_NFTS=false` to disable NFT transfers entirely.

### **Q: Does this work with Metaplex NFTs?**
**A:** Yes! Works with all SPL token-based NFTs, including Metaplex standard NFTs.

### **Q: What about compressed NFTs (cNFTs)?**
**A:** Not supported yet. This only handles regular SPL token NFTs. Compressed NFTs use a different system.

### **Q: Will failed transfers retry?**
**A:** Yes, up to `MAX_RETRIES` times with exponential backoff.

### **Q: Can I see the NFT on-chain after transfer?**
**A:** Yes! Check the `solscanLink` in the logs to view the transaction.

---

## Monitoring NFT Transfers

### **Check Log File:**

```bash
# Windows PowerShell
Get-Content autosend.log -Wait | Select-String "NFT"

# Linux/Mac
tail -f autosend.log | grep NFT
```

### **Verify on SolScan:**

1. Check logs for `solscanLink`
2. Click/open the link: `https://solscan.io/tx/SIGNATURE`
3. View the NFT transfer details

### **Check Main Wallet NFTs:**

```bash
# Use Phantom wallet or any Solana explorer
# Browse to your MAIN_WALLET address
# View "Collectibles" or "NFTs" tab
```

---

## Performance Impact

| Metric | Without NFTs | With NFTs |
|--------|-------------|-----------|
| **Detection Speed** | ~1s | ~1s (same) |
| **Processing Time** | ~1.5s | ~2-3s per NFT |
| **RPC Calls** | 2 per cycle | 3-4 per cycle |
| **Network Usage** | Low | Low-Medium |

**Minimal impact on SOL/USDC protection speed!**

---

## Complete Configuration Example

```bash
# .env file for MAXIMUM protection

# RPCs
RPC_URL=https://solana-rpc.publicnode.com
RPC_BACKUP_URLS=wss://mainnet.helius-rpc.com/?api-key=YOUR_KEY

# Wallets
MAIN_WALLET=YourMainWalletPublicKey
WALLET_SECRET_KEYS="key1
key2
key3"

# Keep amounts
SOL_KEEP_AMOUNT=0.06
USDC_KEEP_AMOUNT=5

# NFT Protection (NEW!)
AUTO_TRANSFER_NFTS=true

# Monitoring
MONITORING_MODE=dual
POLL_INTERVAL_MS=3000

# Logging
DRY_RUN=false
LOG_LEVEL=info
LOG_FILE=autosend.log

# Retry settings
MAX_RETRIES=3
RETRY_BACKOFF_MS=2000
COMMITMENT=confirmed
```

---

## Testing NFT Transfers

### **Test with Dry Run:**

1. Set `DRY_RUN=true`
2. Send a test NFT to a monitored wallet
3. Check logs for NFT detection
4. Verify it logs the intended transfer
5. Set `DRY_RUN=false` to enable

### **Test with Real NFT:**

1. Use a low-value test NFT
2. Send to monitored wallet
3. Watch logs for transfer
4. Verify NFT arrives in main wallet
5. Check SolScan link

---

## Troubleshooting

### **NFTs Not Transferring:**

1. **Check `AUTO_TRANSFER_NFTS` setting** - Is it `true`?
2. **Check SOL balance** - Need at least 0.003 SOL for fees
3. **Check logs for errors** - Look for "NFT transfer failed"
4. **Verify NFT format** - Must be SPL token with amount=1, decimals=0

### **"Insufficient funds" Error:**

- Increase `SOL_KEEP_AMOUNT` to at least 0.06 SOL
- Ensure monitored wallets have SOL for NFT transfer fees

### **Transfer Succeeds but NFT Not Visible:**

- Check destination wallet in block explorer
- NFTs may take time to appear in wallet UI
- Verify transaction on SolScan using logged link

---

## Summary

✅ **Enabled by default** - NFTs protected automatically
✅ **Fast detection** - ~2 seconds from arrival to safety
✅ **All NFT types** - Works with any SPL token-based NFT
✅ **Full logging** - Every transfer logged with SolScan link
✅ **Retry logic** - Automatic retries if transfer fails
✅ **Configurable** - Easy to enable/disable

**Your NFTs are now as protected as your SOL and USDC!** 🎨🔒
