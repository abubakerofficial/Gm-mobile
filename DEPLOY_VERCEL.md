# GM Mobile (جی ایم موبائل) — GitHub & Vercel Deployment Guide

## 1. GitHub پر کوڈ اپلوڈ کریں
1. AI Studio میں **GitHub** بٹن دبائیں اور پراجیکٹ کی تمام فائلیں اپنی Repository میں Push کر دیں (`firebase-applet-config.json`، `vercel.json` اور `src/assets/images/` لازمی شامل ہوں)۔

## 2. Vercel پر Live کریں
1. [vercel.com](https://vercel.com) کھولیں → **Add New → Project** → اپنی Repository منتخب کریں۔
2. Vercel خود ہی سیٹنگز پہچان لے گا (**Framework:** `Vite`، **Build:** `npm run build`، **Output:** `dist`) → **Deploy** دبائیں۔

## 3. الگ Admin Panel لنک
پبلک ویب سائٹ میں کوئی Admin بٹن نظر نہیں آتا۔ ایڈمن پینل الگ لنک پر کھلتا ہے:
- `https://your-app.vercel.app/admin` *(بیک اپ: `https://your-app.vercel.app/#/admin`)*

## 4. اپنا Gmail دیے بغیر کلائنٹ کو Email + Password یا Google ایڈمن بنائیں
1. [Firebase Console](https://console.firebase.google.com) → **`gen-lang-client-0635283081`** → **Authentication → Sign-in method → Email/Password** آن کر کے **Save** کریں۔
2. **Authentication → Users → Add user** میں خریدار کا Gmail اور پاسورڈ شامل کریں۔
3. اپنے `/admin` لنک سے لاگ ان کریں → **Settings** میں جا کر **"Authorize Buyer / Staff Gmail"** میں خریدار کا وہی Gmail ڈال کر **Add Admin** دبائیں۔
4. خریدار `/admin` پر اپنے Email + Password سے لاگ ان کر کے پہلی بار **Send Verification Email** سے تصدیق کرے اور ایڈمن پینل استعمال کرے۔

## 5. Firebase Authorized Domains
1. [Firebase Console](https://console.firebase.google.com) → **`gen-lang-client-0635283081`** → **Authentication → Settings → Authorized domains**۔
2. اپنی InfinityFree ڈومین (`gmmobile.free.je`) اور Vercel ڈومین (بغیر `http://` یا `https://` کے) **Add domain** سے شامل کریں۔
