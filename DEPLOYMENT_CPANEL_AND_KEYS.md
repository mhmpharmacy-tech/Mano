# راهنمای جامع استقرار مانوکید روی هاست Node.js (cPanel / DirectAdmin) و فهرست کامل کلیدهای اجرایی

این سند حاصل بررسی نهایی (Devil's Advocate Audit) بر روی کل پروژه وب، سرور و اپلیکیشن اندروید **مانوکید (MANO Kid)** است تا بتوانید بدون خطا بک‌اند را به هاست شخصی **cPanel** یا **DirectAdmin** منتقل کنید.

---

## ۱. جمع‌بندی ایرادهای بحرانی که پیش از تحویل پیدا و اصلاح شدند

1. **خطای هم‌پوشانی محدودیت نرخ (Rate-Limit Collision) پشت پروکسی cPanel/DirectAdmin**:
   - سرور قبلاً `trust proxy` را تنظیم نمی‌کرد؛ در نتیجه پشت Apache/Nginx/LiteSpeed هاست، آی‌پی همه کاربران `127.0.0.1` ثبت می‌شد و یک کاربر می‌توانست سهمیه AI همه را مسدود کند.
   - **اصلاح اعمال‌شده**: متغیر امن `MANO_TRUST_PROXY=1` (فقط ۱ لایه پروکسی هاست، با رد مقادیر نامعتبر/باز) در `server/webRuntime.ts` و `server.ts` اضافه شد.
2. **ناسازگاری Phusion Passenger در cPanel/DirectAdmin با `scripts/start-web.mjs`**:
   - اسکریپت قبلی `tsx` را به‌عنوان Child Process اجرا می‌کرد که در **Node.js Selector** هاست‌های اشتراکی خطای پورت/پروسه می‌دهد.
   - **اصلاح اعمال‌شده**: فایل استاندارد **`app.cjs`** و **`scripts/cpanel-entry.mjs`** ساخته شد که Express را به‌صورت مستقیم داخل همان پروسه Passenger اجرا و فایل `.env` را به‌صورت ایمن بارگذاری می‌کند.
3. **حذف `'unsafe-inline'` از سیاست امنیتی CSP پرتال داروسازان (`/pharmacist/`)**:
   - صفحه `/pharmacist/` قبلاً اسکریپت درون‌خطی داشت و CSP آن بازتر بود. اکنون پرتال اختصاصی داروسازان کاملاً با فایل‌های مجزای `portal.js` و `portal.css` پیاده‌سازی شده و `script-src` آن به `'self'` محدود شده است.
4. **لینک‌های شکسته داروها در راهنمای علائم و صفحه پوست وب**:
   - چند `slug` دارو در `symptomFlows.ts` و `SkinScreen.tsx` با فهرست واقعی `MEDICATIONS_CATALOG` هم‌خوانی نداشتند که همگی به شناسه‌های معتبر متصل و با تست خودکار قفل شدند.
5. **تکمیل و همگام‌سازی ۱۰ داروی ایرانی + ۲ علامت جدید (دل‌درد و پوست) + جداسازی کامل خانواده و داروساز** در هر دو نسخه وب و اندروید.

---

## ۲. جدول کامل تمام کلیدهای اجرایی و متغیرهای محیطی (`.env`)

> **قانون طلایی امنیت**: کلیدهایی که پیشوند `VITE_` دارند در باندل فرانت‌اند قرار می‌گیرند و عمومی‌اند. هرگز `GEMINI_API_KEY`، `MANO_GATEWAY_ACCESS_TOKEN`، `DATABASE_URL` یا `KAVENEGAR_API_KEY` را با پیشوند `VITE_` تعریف نکنید و هرگز فایل `.env` را در Git یا پوشه `public/` قرار ندهید.

### الف) هسته وب و هاست cPanel / DirectAdmin (ضروری)

| کلید | وضعیت | مقدار پیشنهادی روی هاست | توضیح |
|---|---|---|---|
| `NODE_ENV` | **الزامی** | `production` | فعال‌سازی هدرهای امنیتی CSP، کش ایمن باندل‌ها و سرو کردن پوشه `dist/` |
| `PORT` | **الزامی** | تنظیم خودکار Passenger (یا `3000`) | پورت شنود سرور Express (Passenger خودش تزریق می‌کند) |
| `HOST` | اختیاری | `0.0.0.0` | آدرس bind سرور |
| `MANO_TRUST_PROXY` | **الزامی روی هاست** | `1` | اعتماد دقیقاً به ۱ لایه Reverse Proxy هاست برای تفکیک آی‌پی کاربران |

### ب) گذرگاه محدود و قابل ممیزی Gemini AI (فقط سمت سرور — اختیاری)

> تمام موتورهای حیاتی بالینی (تریاژ علائم، دل‌درد، پوست، محاسبه‌گر تب‌بر، واکسن، رشد و دارونامه) **۱۰۰٪ آفلاین و مستقل از Gemini** کار می‌کنند. اگر `MANO_CLINICAL_SERVICE_ENABLED=false` باشد، سایت و اپ کامل کار می‌کنند و مسیرهای AI بسته (fail-closed) می‌مانند.

| کلید | وضعیت هنگام فعال‌سازی AI | مقدار پیش‌فرض / نمونه | توضیح |
|---|---|---|---|
| `MANO_CLINICAL_SERVICE_ENABLED` | **الزامی** | `false` (برای فعال‌سازی: `true`) | کلید اصلی فعال/غیرفعال‌سازی سرویس AI |
| `GEMINI_API_KEY` | **الزامی (محرمانه)** | کلید Google AI Studio | فقط در سمت سرور خوانده می‌شود؛ هرگز در `/api/health` یا لاگ چاپ نمی‌شود |
| `MANO_GATEWAY_ACCESS_TOKEN` | **الزامی (محرمانه)** | رشته تصادفی حداقل ۳۲ کاراکتر | توکن احراز تماس‌گیرنده مجاز به `/api/gemini/*` و `/api/ai-gateway/audit` |
| `GEMINI_MODEL` | اختیاری | `gemini-3.8-flash` | مدل انتخابی (باید عضو لیست مجاز زیر باشد) |
| `GEMINI_ALLOWED_MODELS` | اختیاری | `gemini-3.8-flash,gemini-3.5-flash-lite,gemini-4-argon` | فهرست سفید مدل‌های مجاز |
| `GEMINI_TIMEOUT_MS` | اختیاری | `15000` | حداکثر زمان انتظار پاسخ مدل (میلی‌ثانیه) |
| `GEMINI_MAX_RETRIES` | اختیاری | `2` | سقف تلاش مجدد محدود |
| `GEMINI_RETRY_BASE_MS` | اختیاری | `400` | فاصله پایه backoff تلاش مجدد |
| `GEMINI_RATE_LIMIT_MAX` | اختیاری | `12` | سقف درخواست هر کاربر در هر پنجره زمانی |
| `GEMINI_RATE_LIMIT_WINDOW_MS` | اختیاری | `60000` | پنجره زمانی محدودیت نرخ (۱ دقیقه) |
| `GEMINI_BUDGET_MAX_REQUESTS` | اختیاری | `120` | سقف بودجه کل درخواست‌ها در پنجره بودجه |
| `GEMINI_BUDGET_MAX_CHARS` | اختیاری | `240000` | سقف کاراکتر ورودی/خروجی در پنجره بودجه |
| `GEMINI_BUDGET_WINDOW_MS` | اختیاری | `3600000` | پنجره زمانی بودجه (۱ ساعت) |

### ج) همگام‌سازی ابری وب و Firebase (اختیاری — زمان Build)

این کلیدها فقط در صورت نیاز به ورود آنلاین وب در `npm run build` استفاده می‌شوند و CSP سرور نیز خودکار فقط به همین دامنه Firebase محدود می‌شود:

- `VITE_MANO_ONLINE_ENABLED` (`false` یا `true`)
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_FUNCTIONS_REGION` (پیش‌فرض: `us-central1`)
- `VITE_FIREBASE_APPCHECK_SITE_KEY` (کلید reCAPTCHA Enterprise / v3 برای App Check وب)

### د) بک‌اند مستقل مراقبت / PostgreSQL / پیامک (اختیاری)

در صورت راه‌اندازی سرویس مستقل `independent-backend/care/`:
- `MANO_INDEPENDENT_STAGE_ENABLED`, `MANO_STAGE_CARE_ENABLED`, `MANO_STAGE_ACCESS_TOKEN`, `MANO_CARE_LIARA_REVIEW`
- `DATABASE_URL` (اتصال PostgreSQL با SSL)
- `MANO_CARE_SMS_ENABLED`, `KAVENEGAR_API_KEY`, `MANO_CARE_SMS_TEMPLATE`

---

## ۳. راهنمای گام‌به‌گام استقرار روی هاست cPanel / DirectAdmin

### پیش‌نیاز هاست
- فعال بودن **Setup Node.js App** (CloudLinux / Phusion Passenger) با **Node.js 22 LTS** (نسخه ۲۲ پشتیبانی بومی اجرای `server.ts` را بدون نیاز به کامپایلر اضافی دارد).
- گواهی **SSL (HTTPS)** فعال روی دامنه اصلی (مانند `https://manokid.ir`).

### مراحل انتقال و اجرا

1. **ساخت نسخه تولید روی سیستم خودتان (یا ترمینال هاست):**
   ```bash
   npm ci
   npm run build
   ```
   اطمینان حاصل کنید پوشه `dist/` شامل `dist/index.html` و `dist/pharmacist/index.html` ساخته شده است.

2. **آپلود فایل‌ها به پوشه اپلیکیشن در هاست (مثلاً `/home/USERNAME/manokid-app` — بیرون از `public_html`!):**
   - فایل‌ها و پوشه‌های مورد نیاز روی هاست:
     `app.cjs`, `server.ts`, `package.json`, `package-lock.json`, `server/`, `scripts/`, `dist/`, `src/data/` (در صورت ارجاع سرور)
   - **هرگز فایل `.env` را داخل `public_html` قرار ندهید.**

3. **ساخت اپلیکیشن در پنل cPanel / DirectAdmin → Setup Node.js App:**
   - **Node.js version**: `22.x`
   - **Application mode**: `Production`
   - **Application root**: `manokid-app`
   - **Application URL**: دامنه شما (مثلاً `manokid.ir`)
   - **Application startup file**: `app.cjs`
   - در بخش **Environment variables** پنل، متغیرهای مورد نیاز از جدول بالا (حداقل `NODE_ENV=production` و `MANO_TRUST_PROXY=1`) را وارد کنید.

4. **نصب وابستگی‌ها و تست پیش‌پرواز (Preflight):**
   در ترمینال محیط مجازی Node.js هاست اجرا کنید:
   ```bash
   npm ci --omit=dev
   npm run preflight:host
   ```
   اگر همه موارد با `[OK]` عبور کردند، اپلیکیشن را از پنل **Restart** کنید.

5. **بررسی سلامت پس از بالا آمدن سایت:**
   - صفحه اصلی خانواده: `https://YOUR_DOMAIN/`
   - پرتال جداگانه داروسازان: `https://YOUR_DOMAIN/pharmacist/`
   - سلامت سرور (بدون افشای هیچ کلیدی): `https://YOUR_DOMAIN/api/health`
   - آمادگی سرور: `https://YOUR_DOMAIN/api/ready`

---

## ۴. چک‌لیست نهایی انتشار اپلیکیشن اندروید (Devil's Advocate)

1. **احراز هویت و قوانین Firestore (`firestore.rules`)**:
   - قوانین پیش‌فرض deny-all و بررسی مالکیت `isOwner(userId)` فعال است و کلاینت امکان دست‌کاری پرونده‌های مشاوره یا نقش داروساز را ندارد.
2. **Firebase App Check برای نسخه انتشار گوگل‌پلی**:
   - کلاس `AppCheckInit.kt` در بیلد Debug از `DebugAppCheckProviderFactory` استفاده می‌کند تا تست روی شبیه‌ساز بدون خطا انجام شود. پیش از انتشار عمومی در کافه‌بازار/مایکت/گوگل‌پلی، Provider نسخه Release را به **Play Integrity** تغییر دهید و SHA-256 کلید Release را در کنسول Firebase ثبت کنید.
3. **اتصال App Links (`public/.well-known/assetlinks.json`)**:
   - پیش از تبلیغ QR کد داروخانه‌ها، اثرانگشت `SHA-256` کی‌استور انتشار (Release Keystore) را جایگزین مقدار نمونه در `assetlinks.json` کنید و در `https://YOUR_DOMAIN/.well-known/assetlinks.json` سرو نمایید.
4. **جداسازی کامل خانواده و داروساز**:
   - در وب: خانواده در `/` و پرتال اختصاصی داروسازان در `/pharmacist/` (با لینک جداگانه در منوی ابزارها و صفحه مشاوره).
   - در اندروید: خانواده در مسیر `AskPharmacistRoute` و داروسازان در مسیر مستقل `PharmacistPortalRoute` (از منوی کشویی و کارت جداگانه) با احراز صلاحیت صرفاً سروری.
