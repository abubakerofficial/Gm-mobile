# GM Mobile (جی ایم موبائل) — GitHub & Vercel Deployment Guide

## 1. GitHub پر کوڈ اپلوڈ کریں
1. AI Studio میں اوپر **GitHub** بٹن دبائیں اور اپنا GitHub اکاؤنٹ کنیکٹ کریں۔
2. نئی Repository بنائیں (مثال: `gm-mobile-store`) اور پراجیکٹ کی تمام فائلیں Push کر دیں۔
   - یقین کر لیں کہ `firebase-applet-config.json`، `vercel.json` اور `src/assets/images/` کی فائلیں repository میں موجود ہیں۔

## 2. Vercel پر Live کریں
1. [vercel.com](https://vercel.com) پر جائیں اور GitHub سے لاگ ان کریں۔
2. **Add New → Project** پر کلک کریں اور اپنی `gm-mobile-store` repository منتخب کریں۔
3. Vercel خود ہی Vite سیٹ اپ پہچان لے گا:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. **Deploy** پر کلک کریں۔ کچھ سیکنڈ میں آپ کی ویب سائٹ لائیو ہو جائے گی۔

## 3. Admin Panel (Google Sign-In) کے لیے ضروری سیٹ اپ
ویب سائٹ لائیو ہونے کے بعد آپ کو ایک Vercel لنک ملے گا (مثال: `gm-mobile-store.vercel.app`)۔ ایڈمن پینل میں Google لاگ ان چلانے کے لیے:
1. [Firebase Console](https://console.firebase.google.com) کھولیں → اپنا پروجیکٹ **`gen-lang-client-0635283081`** منتخب کریں۔
2. **Authentication → Settings → Authorized domains** میں جائیں۔
3. **Add domain** پر کلک کریں اور اپنا Vercel domain (بغیر `https://` کے) شامل کریں، جیسے: `gm-mobile-store.vercel.app`۔

## 4. واٹس ایپ نمبر اور ریٹ تبدیل کرنا
- ڈیفالٹ واٹس ایپ نمبر **`03090798027`** (`+92 309 0798027`) سیٹ کر دیا گیا ہے۔
- ایڈمن پینل (`udmahii6@gmail.com`) سے لاگ ان کر کے آپ کسی بھی وقت قیمتیں، تصاویر، اسٹاک، اور واٹس ایپ نمبر تبدیل کر سکتے ہیں۔

## English Quick Summary
1. Click the **GitHub** button in AI Studio and push the repository.
2. Import that repository in **Vercel** (`Vite`, Build: `npm run build`, Output: `dist`) and deploy.
3. In **Firebase Console → Authentication → Settings → Authorized domains**, add your `*.vercel.app` domain so Admin Panel Google Sign-In works.
