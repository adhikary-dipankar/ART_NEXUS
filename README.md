<div align="center">

# ART_NEXUS — Premium Art Marketplace

[![Live — ART_NEXUS](https://img.shields.io/badge/ART__NEXUS-LIVE-00ff88?style=for-the-badge&logo=vercel&logoColor=white)](https://nexusart-snowy.vercel.app/)

[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat&logo=next.js)](https://nextjs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Auth%20%26%20DB-3FCF8E?style=flat&logo=supabase&logoColor=white)](https://supabase.com/)
[![Vercel](https://img.shields.io/badge/Vercel-Hosting-black?style=flat&logo=vercel)](https://vercel.com/)

</div>

## What Is ART_NEXUS?
- A premium, creator‑friendly marketplace to host, protect, and sell digital art
- Direct UPI payments for India; buy/unlock original downloads after support
- Mobile‑ready experience with secure canvas rendering and interaction gating

## Live Demo
- Visit: https://nexusart-snowy.vercel.app/

## Key Features
- Sell Art
  - Upload artworks as Free or Paid, attach your UPI ID
  - Buyers scan QR (desktop) or use UPI intent links to support and unlock downloads
- Discover & Collect
  - Like, Save to Vault, Share, Comment; follow creators and view public profiles
- Creator Tools
  - Edit artwork details, delete items, view followers, manage profile and avatar
- Secure Viewing
  - Canvas rendering and overlays to deter casual theft; gated actions for guests
- Polished UX
  - Success popups with sound, compact action bar, responsive footer and modals

## How Selling Works (Creators)
- Create an account and fill in your UPI ID in Settings
- Upload an artwork and set it Free or Paid with price
- Share your public profile/collections; buyers support via UPI to unlock download

## How Buying Works (Collectors)
- Browse Featured, Trending, and Collections
- Support paid artworks via UPI; the original download unlocks after payment
- Use Like/Save/Comment to engage; follow creators to track updates

## Tech Stack
- Next.js 14 App Router
- Supabase (Auth, Database, Storage, RLS)
- React 18, lucide‑react icons, qrcode

## Quick Start
1. Install
   - `npm install`
2. Configure env
   - Create `.env.local`:
     - `NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>`
     - `NEXT_PUBLIC_SITE_URL=http://localhost:3000` (or your Vercel domain)
   - Reads in: [supabaseClient.js](file:///Users/dipankaradhikary/Projects/ART_NEXUS/lib/supabaseClient.js)
3. Run
   - `npm run dev` → open http://localhost:3000

## Database & Storage
- Storage bucket
  - Create `artworks` bucket for original files
- Tables & policies
  - Schema and RLS: [schema.sql](file:///Users/dipankaradhikary/Projects/ART_NEXUS/db/schema.sql)

## Deploy to Vercel
1. Push your repo to GitHub/GitLab/Bitbucket
2. Import in Vercel → New Project
3. Environment Variables (Preview & Production):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL=https://<your-domain>.vercel.app`
4. Deploy and verify

## OAuth Redirects (Supabase)
- Authentication → URL Configuration:
  - Site URL: your Vercel domain (`https://<your-domain>.vercel.app`)
  - Redirect URLs: include your domain and `https://*.vercel.app` for previews
- The app redirects with `NEXT_PUBLIC_SITE_URL`:
  - See: [NavBar.js](file:///Users/dipankaradhikary/Projects/ART_NEXUS/components/NavBar.js)

## Troubleshooting
- Supabase not configured
  - Set all envs in Vercel (Preview & Production), then redeploy
- Login redirects to localhost
  - Update Supabase Site/Redirect URLs to your Vercel domain
- Sanity check
  - Visit `/debug` for a quick configuration check:
    - [debug page](file:///Users/dipankaradhikary/Projects/ART_NEXUS/app/debug/page.js)

## Scripts
- `npm run dev` — start development
- `npm run build` — build production bundle
- `npm run start` — start production server
- `npm run lint` — run ESLint

## Notes
- Do not commit `.env.local` (contains keys)
- UPI flow is designed for India; adapt payments for other regions as needed
