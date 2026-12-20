# GM Mobile (جی ایم موبائل) — InfinityFree & Dedicated `/admin` Setup Guide

## 1. InfinityFree پر اپلوڈ کریں (`gm-mobile-infinityfree.zip`)
پروجیکٹ کا تازہ ترین بلڈ **`gm-mobile-infinityfree.zip`** اب صرف **4 ضروری فائلوں** پر مشتمل ہے (تمام تصاویر اسی میں embedded ہیں — کوئی اضافی `src/` فولڈر نہیں):

1. InfinityFree کا **Control Panel → File Manager (`filemanager.ai`)** یا **FileZilla FTP** کھولیں۔
2. **پہلے `htdocs/` فولڈر کے اندر جائیں** (یا `gmmobile.free.je/htdocs/` کھولیں)۔
3. **`gm-mobile-infinityfree.zip`** کو **`htdocs/`** میں extract کریں — صرف یہ 4 فائلیں آئیں گی:
   - `index.html`
   - `.htaccess` (یہ فائل `/admin` لنک اور تیز کیشنگ کے لیے ضروری ہے)
   - `assets/index-*.js`
   - `assets/index-*.css`

## 2. الگ Admin Panel لنک (پبلک اسٹور سے چھپا ہوا)
اب پبلک ویب سائٹ کے اوپر کوئی **Admin** بٹن نظر نہیں آتا۔ صرف آپ (یا جسے آپ لنک دیں) الگ لنک سے ایڈمن پینل کھول سکتے ہیں:
- **InfinityFree پر:** `https://your-domain.rf.gd/admin` *(بیک اپ لنک: `https://your-domain.rf.gd/#/admin`)*
- **Vercel پر:** `https://your-app.vercel.app/admin` *(بیک اپ لنک: `https://your-app.vercel.app/#/admin`)*

## 3. اپنا Gmail دیے بغیر خریدار / کلائنٹ کو Email + Password یا Google رسائی دیں
اگر آپ یہ ویب سائٹ کسی خریدار یا دکاندار کو سیل کرتے ہیں تو آپ کو اپنا ذاتی Gmail دینے کی بالکل ضرورت نہیں:
1. [Firebase Console](https://console.firebase.google.com) کھولیں → پروجیکٹ **`gm-mobile-8ac29`** منتخب کریں۔
2. **Authentication → Sign-in method → Email/Password** کو **Enable** کر کے **Save** کریں۔
3. **Authentication → Users → Add user** میں جا کر خریدار کا اپنا Gmail اور جو پاسورڈ آپ رکھنا چاہیں وہ لگا کر **Add user** دبائیں۔
4. خود **`/admin`** کھول کر اپنے مالک اکاؤنٹ سے لاگ ان کریں → **اسٹور سیٹنگز (Settings)** میں نیچے **"Authorize Buyer / Staff Gmail"** میں خریدار کا وہی Gmail لکھ کر **Add Admin** دبائیں۔
5. اب خریدار **`/admin`** کھول کر اپنے **Email اور Password** (یا Google) سے لاگ ان کرے، پہلی دفعہ **Send Verification Email** دبا کر اپنے inbox والے لنک سے verify کرے، اور پھر **"I've Verified — Check Again"** دبا دے — پورا ایڈمن پینل کھل جائے گا!
6. ضرورت ختم ہونے پر آپ ایک کلک سے **Remove** بھی کر سکتے ہیں۔

## 4. ضروری قدم — Firebase Authorized Domains
**InfinityFree** (`gmmobile.free.je`) اور **Vercel** دونوں پر Google لاگ ان اور ایرر فری سیٹ اپ کے لیے:
1. [Firebase Console](https://console.firebase.google.com) کھولیں → پروجیکٹ **`gm-mobile-8ac29`** منتخب کریں۔
2. **Authentication → Settings → Authorized domains** میں جائیں۔
3. **Add domain** دبا کر دونوں ڈومینز (بغیر `http://` یا `https://` کے) شامل کریں:
   - `gmmobile.free.je` (آپ کی InfinityFree ڈومین)
   - آپ کی Vercel ڈومین (مثلاً `gm-mobile-store.vercel.app`)

## 5. نئے Firebase پراجیکٹ (`gm-mobile-8ac29`) میں Firestore Rules لگائیں
1. **Firestore Database** میں جا کر `(default)` ڈیٹا بیس Create کریں (**Production mode** میں)۔
2. **Firestore Database → Rules** کھولیں، اس ریپوزٹری کی `firestore.rules` فائل کا پورا کوڈ وہاں پیسٹ کریں، اور **Publish** دبائیں۔

