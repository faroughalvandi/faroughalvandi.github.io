# چک‌لیست انتشار و SEO

## داخل مخزن
- [x] صفحه ورودی HTML واقعی و بدون meta-refresh
- [x] عنوان و توضیحات متا اختصاصی
- [x] Canonical و hreflang برای صفحات چندزبانه رزومه
- [x] Open Graph و Twitter Card با تصویر 1200×630
- [x] داده ساختاریافته Schema.org برای صفحه رزومه‌ها، پروفایل و هر CV
- [x] robots.txt، sitemap.xml، favicon، manifest و صفحه 404
- [x] تصویر پروفایل با alt و ابعاد مشخص
- [x] پنل مدیریت دارای فرم‌های افزودن/ویرایش/حذف آیتم‌ها
- [x] اعتبارسنجی JSON در پنل، سرور محلی و Worker
- [x] نسخه پشتیبان پیش از ثبت تغییرات محلی
- [x] جلوگیری از overwrite هنگام اختلاف SHA و ثبت بی‌مورد backup

## تست محلی
```bash
node server.js
npm run check
```

## انتشار GitHub Pages
1. تغییرات را در شاخه `main` push کنید.
2. صفحه اصلی و شش نشانی رزومه را پس از انتشار باز کنید.
3. در Google Search Console مالکیت دامنه/URL-prefix را تأیید کنید.
4. فایل `https://faroughalvandi.github.io/sitemap.xml` را ثبت کنید.
5. با URL Inspection صفحه اصلی، portfolio و هر شش رزومه را تست کنید.
6. بعد از هر تغییر مسیر، sitemap و canonical را هماهنگ کنید.

## فعال‌سازی پنل راه‌دور
- Cloudflare Worker را Deploy کنید.
- `GITHUB_TOKEN`، `ADMIN_PASSWORD` و `SESSION_SECRET` را فقط به‌صورت Worker Secrets تنظیم کنید.
- `ALLOWED_ORIGIN` را روی `https://faroughalvandi.github.io` قرار دهید.
- در `js/config.js`، `local:false` و آدرس Worker واقعی را قرار دهید.
- ورود و ذخیره/بازخوانی را با محتوای آزمایشی بی‌خطر تست کنید.

> SEO رتبه یا ایندکس فوری را تضمین نمی‌کند؛ Google بر اساس کیفیت محتوا، قابلیت خزش، رقابت و سیگنال‌های دیگر تصمیم می‌گیرد.
