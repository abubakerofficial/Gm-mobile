# GM Mobile (جی ایم موبائل) — InfinityFree & Vercel Setup Guide

## 1. InfinityFree پر اپلوڈ کریں (`dist/` اور `gm-mobile-infinityfree.zip`)
پروجیکٹ کا مکمل تیز رفتار static بلڈ **`dist/`** فولڈر اور **`gm-mobile-infinityfree.zip`** فائل میں تیار ہے۔

1. InfinityFree کا **Control Panel → File Manager** کھولیں (یا **FileZilla FTP** کنیکٹ کریں)۔
2. **`htdocs/`** فولڈر کھولیں (پہلے سے موجود خالی `index2.html` ہو تو ہٹا دیں)۔
3. **`gm-mobile-infinityfree.zip`** کی تمام فائلیں (یا `dist/` فولڈر کے اندر والی تمام فائلیں) سیدھا **`htdocs/`** میں اپلوڈ / extract کریں:
   - `index.html`
   - `.htaccess` (تیز کیشنگ اور SPA لنکس کے لیے بہت ضروری ہے)
   - `assets/`
   - `src/assets/images/`
4. اپنی InfinityFree ڈومین کھولیں — ویب سائٹ فوراً موبائل اور پی سی پر تیز لوڈ ہوگی!

> خود دوبارہ بلڈ بنانے کے لیے کمپیوٹر پر `npm install` اور پھر `npm run build` چلائیں — نئی فائلیں `dist/` میں بن جائیں گی۔

## 2. Admin Panel لاگ ان (InfinityFree اور Vercel دونوں کے لیے)
ایڈمن پینل صرف آپ کے Google اکاؤنٹ **`udmahii6@gmail.com`** سے کھلتا ہے۔

### سائن ان کرنے کا طریقہ:
1. ویب سائٹ کے اوپر دائیں کونے میں **ایڈمن / Admin (👤)** بٹن پر کلک کریں۔
2. **Google سے سائن ان کریں** بٹن دبائیں اور **`udmahii6@gmail.com`** منتخب کریں۔
3. لاگ ان ہوتے ہی آپ قیمتیں، تصاویر، اسٹاک، آرڈرز، اور واٹس ایپ نمبر (**`03090798027`**) تبدیل کر سکتے ہیں۔

### ضروری قدم (InfinityFree اور Vercel ڈومینز پر لاگ ان چلانے کے لیے):
1. [Firebase Console](https://console.firebase.google.com) کھولیں → پروجیکٹ **`gen-lang-client-0635283081`** منتخب کریں۔
2. بائیں مینو سے **Authentication → Settings → Authorized domains** کھولیں۔
3. **Add domain** پر کلک کر کے اپنی دونوں ڈومینز (بغیر `https://` اور بغیر `/` کے) شامل کریں:
   - آپ کی InfinityFree ڈومین، مثلاً: `gmmobile.rf.gd` یا `gmmobile.infinityfreeapp.com`
   - آپ کی Vercel ڈومین، مثلاً: `gm-mobile-store.vercel.app`
4. شامل کرنے کے فوراً بعد دونوں ویب سائٹس پر ایڈمن پینل Google سے لاگ ان ہو جائے گا!
   - *(نوٹ: اگر آپ کی ڈومین شامل نہ ہو تو لاگ ان اسکرین خود آپ کو صحیح ڈومین کا نام دکھا دے گی۔)*
   - *(اہم: اگر InfinityFree پر HTTP کی بجائے **HTTPS** / Free SSL آن ہو تو Google لاگ ان اور 3D گیلری دونوں بہترین کام کرتے ہیں۔)*
