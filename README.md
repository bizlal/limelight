# Limelight — Web App

Location-based music discovery platform for independent artists. This repository is the
Limelight **web client**: a Next.js application for discovering artists nearby, streaming
tracks, and managing creator profiles, with wallet-based auth and on-chain rewards through
the LMLT token.

Part of the Limelight platform (2017–2023), which grew to 15,000+ daily active users and
40,000+ artists across 80+ countries and peaked at #4 on the App Store Top Charts.

## What it does

- **Location-based discovery** — surfaces artists and tracks by proximity and engagement
- **Streaming & profiles** — playback, artist pages, and creator dashboards
- **Web3 identity** — wallet + social login via Privy and wagmi
- **Token rewards** — LMLT (ERC-20) integration for rewarding artist engagement
- **Audius integration** — decentralized audio catalog via the Audius SDK

## Stack

- **Framework:** Next.js (React), MongoDB, Firebase / Firebase Admin
- **Web3:** ethers, wagmi, Privy (`@privy-io/react-auth`, `@privy-io/wagmi`)
- **Audio:** `@audius/sdk`
- **Media & data:** Cloudinary, ApexCharts, TanStack Query
- **Analytics:** Vercel Analytics + Speed Insights, Microsoft Clarity
- **Testing:** Jest

## Getting started

```bash
npm install
cp .env.example .env.local   # set MONGODB_URI, FIREBASE_*, PRIVY_*, CLOUDINARY_URL
npm run dev                  # http://localhost:3000
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Local development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run format` | Prettier |

## Related repositories

The Limelight platform spans several repos — mobile app (Flutter), backend services
(Node.js), iOS (Swift), and smart contracts (Solidity) — under the
[`trylimelight`](https://github.com/trylimelight) organization.

---

Built by [Bilal Khalid](https://github.com/bizlal).
