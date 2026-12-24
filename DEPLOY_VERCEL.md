# GM Mobile — GitHub & Vercel Deployment Guide (No Firebase)

## 1. Push to GitHub
Click **GitHub** in AI Studio to push the updated project to your repository.

## 2. Deploy on Vercel
1. Open [vercel.com](https://vercel.com) → **Add New → Project** → select your repository.
2. Vercel auto-detects **Vite** (`npm run build`, output `dist`) → click **Deploy**.

## 3. Direct Admin Panel (Zero Login)
Open **`https://your-app.vercel.app/admin`** *(backup: `/#/admin`)*.
No Firebase, no Gmail login, and no setup required — the Admin Panel opens directly.

## 4. Publish Changes to InfinityFree
1. Make product, price, or WhatsApp changes in `/admin`.
2. Click **Download `store-data.json`**.
3. Upload `store-data.json` into InfinityFree **`htdocs/`** (and optionally replace `public/store-data.json` on GitHub) so both Vercel and InfinityFree stay in sync.
