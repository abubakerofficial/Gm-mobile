# GM Mobile — InfinityFree Deployment Guide (No Firebase)

## 1. Upload to InfinityFree (`htdocs/`)
The latest build removes Firebase completely so there are **no login errors or console setup steps**:
- **`gm-mobile-htdocs.zip`** — Only 5 tiny files (`index.html`, `.htaccess`, `store-data.json`, `assets/index-*.js`, `assets/index-*.css`). Open **`htdocs/`** first, then upload and extract.
- **`index.html` (Single File)** — Everything in 1 file. Upload straight into **`htdocs/`** (no ZIP needed).

## 2. Direct Admin Panel (Zero Login)
Open your domain followed by `/admin`:
- `http://gmmobile.free.je/admin` *(or `http://gmmobile.free.je/#/admin`)*
- `https://your-app.vercel.app/admin` *(or `https://your-app.vercel.app/#/admin`)*

## 3. Sync Changes Between Vercel & InfinityFree
1. Edit products, prices, stock, WhatsApp number, or settings in **`/admin`** (changes save immediately on that browser).
2. Click **Download `store-data.json`** inside Admin → **Overview** or **Settings**.
3. Upload that tiny **`store-data.json`** file straight into InfinityFree **`htdocs/`** (and/or commit it to `public/store-data.json` on GitHub for Vercel). Both sites will automatically show the exact same updated catalog and settings!
