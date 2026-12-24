# Farough Portfolio Admin Worker

API پنل مدیریت. نوشتن فقط با توکن نشست امضاشده (۱ ساعت) و از طریق Secretهای Worker انجام می‌شود.

## Endpoints
`POST /api/auth/login` · `GET /api/auth/me` · `GET|PUT /api/content` (فقط فایل‌های مجاز `data/*.json` (از جمله `data/resumes.json`، `data/seo.json` و `data/portfolio.en.json`) مجاز) · `GET|POST|DELETE /api/media` (فقط `assets/images/{profile,projects,general,og}`)

## Local development
برای تست سریع، اجرای `node server.js` در ریشه پروژه کافی است؛ این حالت از API محلی و ذخیره روی دیسک استفاده می‌کند و نیازی به Wrangler ندارد.

برای تست Worker نیز: `.dev.vars.example` را به `.dev.vars` کپی و سه مقدار را پر کنید (هرگز کامیت نکنید)، سپس `npm install` و `npx wrangler dev --port 8787 --var ALLOWED_ORIGIN:http://127.0.0.1:5500` را اجرا کنید. در `js/config.js` موقتاً `local:false` و `api:"http://127.0.0.1:8787"` قرار دهید.

## Secrets
- `GITHUB_TOKEN`: توکن Fine-grained فقط برای `faroughalvandi/faroughalvandi.github.io` با **Contents: Read and write**.
- `ADMIN_PASSWORD`: رمز یکتا و قوی (غیر از رمزهای قبلی/لو رفته).
- `SESSION_SECRET`: حداقل ۳۲ کاراکتر تصادفی (مثلاً `openssl rand -hex 32`).

## Deploy
```bash
npx wrangler login
npx wrangler secret put GITHUB_TOKEN
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put SESSION_SECRET
npx wrangler deploy
```
سپس در سایت عمومی، آدرس Worker را در فرم ورود پنل وارد کنید؛ برای ثابت‌کردن آن، مقدار `api` در `js/config.js` را با URL واقعی Worker پر کنید. فایل config به‌صورت خودکار فقط روی localhost حالت ذخیره محلی را فعال می‌کند.

## امنیت
- `ALLOWED_ORIGIN` فقط `https://faroughalvandi.github.io` است.
- محدودیت تلاش ورود در Worker «به‌صورت تقریبی» است؛ برای محدودیت قطعی یک Rate Limiting Rule در Cloudflare روی `/api/auth/login` بسازید.
- Logout توکن را فقط از مرورگر پاک می‌کند؛ برای ابطال همهٔ نشست‌ها `SESSION_SECRET` را عوض کنید.


### Internship interests content

The Worker content allowlist includes `data/internship-interests.json`. The Admin panel section “علاقه‌مندی‌های تخصصی و شخصی برای کارآموزی” edits the Persian and English professional-interest areas and personal-interest lists. These values are served at `/resumes/internship-interests.html?lang=fa` and `?lang=en`.
