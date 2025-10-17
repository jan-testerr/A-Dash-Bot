# Deployment Guide - Vercel

## Prerequisites

Before deploying, ensure you have:
- A GitHub account
- A Vercel account
- A PostgreSQL database (Neon, Supabase, or Vercel Postgres)
- A Solana wallet address for receiving USDC payments

## Step 1: Prepare Your Database

### Option A: Vercel Postgres (Recommended)
1. Go to your Vercel dashboard
2. Create a new Postgres database
3. Copy the `DATABASE_URL` connection string

### Option B: Neon (Free Tier Available)
1. Go to [neon.tech](https://neon.tech)
2. Create a new project
3. Copy the connection string

### Option C: Supabase
1. Go to [supabase.com](https://supabase.com)
2. Create a new project
3. Get the direct connection string from Settings → Database

## Step 2: Generate Secrets

### NextAuth Secret
Run this command to generate a random secret:
```bash
openssl rand -base64 32
```
Example output: `your-random-32-character-secret-here`

### Encryption Secret (for private keys)
Run this command to generate a 256-bit hex key:
```bash
openssl rand -hex 32
```
Example output: `your-64-character-hex-key-here-0123456789abcdef`

## Step 3: Push to GitHub

```bash
# Ensure you're on the ui branch
git checkout ui

# Add all files
git add .

# Commit
git commit -m "feat: add Next.js dashboard with on-chain USDC payments"

# Push
git push origin ui
```

## Step 4: Deploy to Vercel

### Via Vercel Dashboard

1. **Import Project**
   - Go to [vercel.com/new](https://vercel.com/new)
   - Click "Import Git Repository"
   - Select your repository
   - Select the `ui` branch

2. **Configure Build Settings**
   - Framework Preset: **Next.js**
   - Root Directory: **apps/web**
   - Build Command: `npx prisma generate && next build`
   - Output Directory: (leave default)
   - Install Command: `npm install`

3. **Add Environment Variables**
   
   Click "Environment Variables" and add:
   
   ```
   DATABASE_URL=your_postgres_connection_string
   NEXTAUTH_SECRET=your_nextauth_secret_from_step_2
   NEXTAUTH_URL=https://your-project.vercel.app
   ENCRYPTION_SECRET=your_encryption_secret_from_step_2
   PAYMENT_WALLET_ADDRESS=your_solana_wallet_address
   NEXT_PUBLIC_RPC_URL=https://solana-rpc.publicnode.com
   RPC_URL=https://solana-rpc.publicnode.com
   ```

4. **Deploy**
   - Click "Deploy"
   - Wait for build to complete (2-3 minutes)

## Step 5: Run Database Migrations

After first deployment:

```bash
# Install Vercel CLI if you haven't
npm i -g vercel

# Login
vercel login

# Link project
cd apps/web
vercel link

# Run migrations
vercel env pull .env.local
npx prisma migrate deploy

# Or run via Vercel CLI:
vercel --prod -- npx prisma migrate deploy
```

Alternatively, add this to your build command in Vercel:
```bash
npx prisma migrate deploy && npx prisma generate && next build
```

## Step 6: Test Your Deployment

1. Visit your Vercel URL: `https://your-project.vercel.app`
2. Click "Sign Up" and create a test account
3. Verify you can log in and see the dashboard

## Step 7: Configure Custom Domain (Optional)

1. Go to your project settings in Vercel
2. Navigate to "Domains"
3. Add your custom domain
4. Update DNS settings as instructed
5. Update `NEXTAUTH_URL` environment variable to your custom domain

## Continuous Deployment

Vercel automatically deploys:
- **Production**: Pushes to `main` or `master` branch
- **Preview**: Pushes to other branches (like `ui`)

To promote your `ui` branch to production:
```bash
git checkout main
git merge ui
git push origin main
```

## Environment Variables Reference

| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:pass@host/db` |
| `NEXTAUTH_SECRET` | Secret for NextAuth JWT encryption | Random 32-char string |
| `NEXTAUTH_URL` | Your app's public URL | `https://app.vercel.app` |
| `ENCRYPTION_SECRET` | 256-bit hex key for encrypting wallet keys | 64-char hex string |
| `PAYMENT_WALLET_ADDRESS` | Your Solana wallet for receiving USDC | Solana public key |
| `NEXT_PUBLIC_RPC_URL` | Public-facing Solana RPC URL | `https://api.mainnet-beta.solana.com` |
| `RPC_URL` | Server-side Solana RPC URL | Same as above or premium endpoint |

## Troubleshooting

### Build Fails with "Prisma Client Not Generated"
**Solution**: Ensure your build command includes `npx prisma generate`

### Database Connection Errors
**Solution**: 
- Check `DATABASE_URL` format
- Ensure database allows connections from Vercel IPs
- For Vercel Postgres, use the connection pooling URL

### Authentication Not Working
**Solution**:
- Verify `NEXTAUTH_URL` matches your deployment URL
- Check `NEXTAUTH_SECRET` is set
- Clear cookies and try again

### Private Keys Won't Decrypt
**Solution**:
- Ensure `ENCRYPTION_SECRET` is exactly 64 hex characters (32 bytes)
- This secret must be the same across all environments

## Monitoring

### View Logs
```bash
vercel logs [deployment-url]
```

### View Database
Use Prisma Studio:
```bash
cd apps/web
npx prisma studio
```

## Scaling Considerations

For production use, consider:

1. **Database Connection Pooling**
   - Use Prisma Accelerate or PgBouncer
   - Prevents connection limit exhaustion

2. **RPC Provider**
   - Use premium RPC endpoints (Helius, QuickNode)
   - Set up fallback URLs in `RPC_BACKUP_URLS`

3. **Rate Limiting**
   - Add middleware for API route protection
   - Use Vercel's Edge Config for rate limit storage

4. **Monitoring**
   - Set up error tracking (Sentry)
   - Monitor payment wallet for stuck transactions

5. **Worker Service**
   - Deploy separate payment monitor service
   - Use Railway, Render, or AWS ECS for long-running processes

## Security Checklist

- [ ] `ENCRYPTION_SECRET` is stored securely
- [ ] `.env.local` is in `.gitignore`
- [ ] Database has strong password
- [ ] Vercel project has appropriate access controls
- [ ] Payment wallet private key is NOT stored in the app
- [ ] Rate limiting is enabled on sensitive endpoints
- [ ] HTTPS is enforced (automatic with Vercel)

## Next Steps

1. Test payment flow with testnet USDC
2. Deploy payment monitor worker (separate service)
3. Set up email notifications
4. Configure monitoring and alerts
5. Add analytics (Vercel Analytics, PostHog, etc.)

---

For questions or issues, refer to:
- [Vercel Documentation](https://vercel.com/docs)
- [Next.js Documentation](https://nextjs.org/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
