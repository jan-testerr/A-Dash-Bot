# Solana Wallet Auto-Transfer Dashboard

A Next.js SaaS platform for automated Solana wallet monitoring and fund transfers. Users pay with USDC on-chain to access the service.

## Features

- 🔐 **Authentication** - Email/password with NextAuth.js
- 💳 **On-Chain Payments** - Accept USDC payments directly on Solana
- ⚙️ **Dashboard** - Configure monitoring settings with beautiful UI
- 🔄 **Auto-Transfer** - Automatically sweep SOL, USDC, and NFTs
- 📊 **Transfer History** - Track all transactions
- 🛡️ **Encrypted Storage** - Private keys encrypted at rest

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React, TypeScript
- **UI**: shadcn/ui components, Tailwind CSS
- **Auth**: NextAuth.js with Credentials provider
- **Database**: PostgreSQL with Prisma ORM
- **Blockchain**: Solana Web3.js, SPL Token
- **Payments**: On-chain USDC monitoring
- **Deployment**: Vercel-ready

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL database
- Solana wallet for receiving payments

### Installation

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```

   Edit `.env.local` with your values:
   - `DATABASE_URL` - PostgreSQL connection string
   - `NEXTAUTH_SECRET` - Random secret for NextAuth
   - `ENCRYPTION_SECRET` - 64-character hex string for encrypting private keys
   - `PAYMENT_WALLET_ADDRESS` - Your Solana wallet for receiving USDC

3. **Initialize database**
   ```bash
   npx prisma migrate dev --name init
   npx prisma generate
   ```

4. **Run development server**
   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000)

## Project Structure

```
apps/web/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── (auth)/            # Auth routes (login, signup)
│   │   ├── (dashboard)/       # Protected dashboard routes
│   │   └── api/               # API routes
│   ├── components/            # React components
│   │   └── ui/               # shadcn components
│   ├── lib/                   # Utilities
│   │   ├── auth.ts           # NextAuth configuration
│   │   ├── db.ts             # Prisma client
│   │   ├── encryption.ts     # Key encryption
│   │   └── pricing.ts        # Plan configuration
│   └── types/                # TypeScript types
└── prisma/
    └── schema.prisma         # Database schema
```

## Payment Flow

1. User signs up and gets a unique payment reference code
2. User selects a plan (Monthly $29 or Yearly $290)
3. User sends USDC to `PAYMENT_WALLET_ADDRESS` with their reference in the memo
4. Background worker monitors the payment wallet for incoming transactions
5. When payment detected with valid reference → subscription activated automatically
6. User can configure monitoring settings and start the service

## Database Schema

### User
- Stores authentication credentials
- Unique `paymentReference` for payment matching
- Links to subscription, monitor config, and payments

### Subscription
- Tracks plan type (free/monthly/yearly)
- Status (active/expired/pending)
- Expiration date

### Payment
- Records incoming USDC transactions
- Signature, amount, reference
- Links to user and subscription

### MonitorConfig
- User's monitoring configuration
- RPC URLs, wallet keys (encrypted), thresholds
- Service on/off toggle

### TransferLog
- History of all transfers
- SOL, USDC, NFT transactions

## API Routes

### Auth
- `POST /api/signup` - Create new user
- `/api/auth/*` - NextAuth routes

### Subscription
- `GET /api/subscription/status` - Get subscription details

### Settings (Coming Soon)
- `GET /api/settings` - Get monitor configuration
- `PUT /api/settings` - Update configuration

### Monitor Control (Coming Soon)
- `POST /api/monitor/start` - Enable monitoring
- `POST /api/monitor/stop` - Disable monitoring

## Deployment to Vercel

1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "Initial dashboard implementation"
   git push origin ui
   ```

2. **Connect to Vercel**
   - Go to [vercel.com](https://vercel.com)
   - Import your repository
   - Select the `ui` branch
   - Set root directory to `apps/web`

3. **Configure Environment Variables**
   Add all variables from `.env.local` in Vercel dashboard

4. **Database Setup**
   - Use Vercel Postgres or external provider (Neon, Supabase)
   - Run migrations: `npx prisma migrate deploy`

5. **Deploy**
   - Vercel will automatically build and deploy
   - Your app will be live at `your-project.vercel.app`

## Security Notes

- Private keys are encrypted using AES-256-GCM before storage
- `ENCRYPTION_SECRET` must be kept secure and never committed
- Payment verification requires transaction confirmation depth
- Rate limiting should be added to API routes in production
- Always use HTTPS in production

## Pricing

- **Free Trial**: 1 wallet, 7 days - $0
- **Monthly Pro**: 10 wallets, 30 days - $29 USDC
- **Yearly Pro**: 10 wallets, 365 days - $290 USDC (17% discount)

## Development Roadmap

- [x] Next.js setup with shadcn/ui
- [x] Authentication system
- [x] Database schema
- [x] Pricing configuration
- [ ] Dashboard pages
- [ ] Settings page with form
- [ ] Payment UI with instructions
- [ ] Payment monitor worker
- [ ] Monitor service integration
- [ ] Transfer history display
- [ ] Email notifications

## License

Proprietary - All rights reserved
