# راهنمای انتشار پروژه روی GitHub

## پیش از انتشار

1. از پوشه فعلی پروژه یک نسخه پشتیبان بگیرید.
2. این نسخه را در پوشه پروژه محلی استخراج و فایل‌ها را با نسخه فعلی مقایسه کنید.
3. مطمئن شوید فایل‌های محرمانه مانند `worker/.dev.vars`، فایل‌های `.env`، رمز ادمین و توکن GitHub در پروژه قرار نگرفته‌اند. فقط فایل نمونه `worker/.dev.vars.example` قابل انتشار است.
4. در ریشه پروژه اجرا کنید:

```bash
npm run check
```

## انتشار در مخزن موجود

در ترمینال، داخل پوشه اصلی پروژه اجرا کنید:

```bash
git status
git remote -v
git add .
git commit -m "Add IT support and network infrastructure resume"
git push origin main
```

اگر شاخه اصلی مخزن شما نام دیگری دارد، به‌جای `main` همان نام را استفاده کنید.

## اگر Push رد شد

ابتدا تغییرات مخزن را دریافت و با تغییرات محلی ترکیب کنید:

```bash
git fetch origin
git pull --rebase origin main
git push origin main
```

اگر هنگام rebase تعارض (conflict) رخ داد، قبل از ادامه، خروجی `git status` را بررسی کنید. از `git push --force` استفاده نکنید.

## نکات امنیتی

- مقدار واقعی `GITHUB_TOKEN`، `ADMIN_PASSWORD` و `SESSION_SECRET` را در Git یا چت قرار ندهید.
- فایل `worker/.dev.vars.example` فقط شامل placeholder است؛ مقادیر واقعی باید به‌صورت Cloudflare Worker Secrets تنظیم شوند.
- انتشار کد روی GitHub به‌تنهایی به معنی Deploy شدن Worker نیست. در صورت تغییر کد Worker، آن را جداگانه با Wrangler منتشر کنید.
