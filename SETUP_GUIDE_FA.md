# راهنمای راه‌اندازی i-Drill

این تنها راهنمای رسمی و به‌روز راه‌اندازی i-Drill به زبان فارسی است. این سند
جایگزین نسخه‌های قبلی هم‌پوشان (`START_HERE_FA.md` و `QUICK_START_FA.md`) شده
که اطلاعات ناهم‌خوان (پورت‌های متفاوت، مسیرهای مطلق مخصوص یک سیستم ویندوزی
خاص) داشتند. برای راهنمای انگلیسی و جزئیات بیشتر به `SETUP.md` مراجعه کنید.

## پیش‌نیازها

- **Python 3.12+**
- **Node.js 18+** و npm
- **PostgreSQL 12+**
- **Docker و Docker Compose** (اختیاری، اما ساده‌ترین راه برای بالا آوردن
  همزمان Postgres/Redis/Kafka/MLflow — نگاه کنید به `docker-compose.yml`)

## راه‌اندازی سریع (با Docker Compose)

`docker-compose.yml` برای سه مقدار امنیتی الزامی هیچ مقدار پیش‌فرض
ناامنی ندارد، پس پیش از اولین اجرا باید مقادیر واقعی بسازید — در غیر
این صورت با خطای «env file .env not found» متوقف می‌شود.

```bash
git clone https://github.com/Ai-ithub/i-drill.git
cd i-drill

cp docker-compose.env.example .env
sed -i "s/^SECRET_KEY=.*/SECRET_KEY=$(openssl rand -hex 32)/" .env
sed -i "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$(openssl rand -hex 16)/" .env
sed -i "s/^DEFAULT_ADMIN_PASSWORD=.*/DEFAULT_ADMIN_PASSWORD=$(openssl rand -hex 16)/" .env
# در macOS دستور sed به یک پسوند پشتیبان صریح نیاز دارد: sed -i '' "s/.../"

docker compose up -d --build
```

**ویندوز (PowerShell)** — چون `openssl`/`sed` به‌صورت پیش‌فرض روی ویندوز نیستند:

```powershell
git clone https://github.com/Ai-ithub/i-drill.git
cd i-drill

Copy-Item docker-compose.env.example .env

function New-RandomHex($bytes) {
    -join ((1..$bytes) | ForEach-Object { "{0:x2}" -f (Get-Random -Maximum 256) })
}
(Get-Content .env) -replace '^SECRET_KEY=.*', "SECRET_KEY=$(New-RandomHex 32)" | Set-Content .env
(Get-Content .env) -replace '^POSTGRES_PASSWORD=.*', "POSTGRES_PASSWORD=$(New-RandomHex 16)" | Set-Content .env
(Get-Content .env) -replace '^DEFAULT_ADMIN_PASSWORD=.*', "DEFAULT_ADMIN_PASSWORD=$(New-RandomHex 16)" | Set-Content .env

docker compose up -d --build
```

(نصب و اجرا بودن Docker Desktop لازم است.)

سپس در مرورگر باز کنید:

- **داشبورد (Frontend):** http://localhost:3001
- **API بک‌اند:** http://localhost:8001
- **مستندات API (Swagger):** http://localhost:8001/docs

مقدار `DEFAULT_ADMIN_PASSWORD` تولیدشده همان رمز عبور حساب کاربری
`admin` است — در صورت نیاز دوباره از فایل `.env` بخوانید.

### اجرا بدون اینترنت

پس از اینکه `docker compose up -d` برای اولین بار ایمیج‌ها را دانلود
کرد، کل مجموعه — فرانت‌اند، بک‌اند، Postgres، Redis، Kafka، MLflow —
کاملاً روی `localhost`/شبکهٔ داخلی Docker اجرا می‌شود. هیچ بخشی از این
برنامه در زمان اجرا به سرویس خارجی وابسته نیست: فرانت‌اند نه فونت/اسکریپت
از CDN می‌آورد (طبق CSP در `frontend/index.html` که فقط `'self'` را
مجاز می‌داند) و نه از سرویس‌های تحلیلی/نقشه/تله‌متری شخص‌ثالث استفاده
می‌کند، و بک‌اند هیچ درخواست HTTP خروجی به سرویس خارجی نمی‌زند. می‌توانید
اتصال شبکه را قطع کنید و داشبورد همچنان کار می‌کند. تنها مواردی که به
اینترنت نیاز دارند یک‌بارمصرف‌اند: `git clone` اولیه، `docker compose
pull` (یا `npm install`/`pip install` در راه‌اندازی دستی زیر)، و اجرای
مجدد `docker compose up` پس از `docker system prune`ای که ایمیج‌های
کش‌شده را پاک کرده باشد.

## راه‌اندازی دستی

برای توسعه فعال (با hot reload) از این روش استفاده کنید؛ سرویس‌های زیرساخت
(Postgres/Kafka) را می‌توانید با Docker Compose یا به‌صورت محلی بالا بیاورید.

### بک‌اند

```bash
pip install -r requirements/backend.txt
pip install -r requirements/dev.txt   # اختیاری: ابزارهای pytest/ruff
cd src/backend
python setup_backend.py               # فقط بار اول: ساخت جداول و داده نمونه
python start_server.py                # یا: uvicorn app:app --reload --port 8001
```

> برای ابزارهای تحقیقاتی RL/ML (PyTorch، TensorBoard و غیره)، علاوه بر پکیج‌های
> بک‌اند، `requirements/ml.txt` را هم نصب کنید.

بک‌اند به متغیر محیطی `SECRET_KEY` نیاز دارد — به `.env.example` در ریشهٔ
پروژه مراجعه کنید یا با دستور زیر یکی بسازید:
```bash
python src/backend/scripts/generate_secret_key.py
```

### فرانت‌اند

```bash
cd frontend
npm install
npm run dev
```

سرور توسعهٔ Vite روی **پورت 3001** اجرا می‌شود (طبق تنظیم واقعی در
`frontend/vite.config.ts`).

## آدرس‌های دسترسی

| صفحه | آدرس |
|------|------|
| پایش لحظه‌ای (صفحهٔ اصلی) | `http://localhost:3001/` |
| داشبورد مدیریت | `http://localhost:3001/dashboard` |
| داشبورد مهندسی | `http://localhost:3001/engineer` |
| داده‌های تاریخی | `http://localhost:3001/historical` |
| پیش‌بینی‌ها | `http://localhost:3001/predictions` |
| تعمیر و نگهداری | `http://localhost:3001/maintenance` |
| گزارش‌گیری | `http://localhost:3001/reporting` |
| مستندات API (Swagger) | `http://localhost:8001/docs` |
| بررسی سلامت سرویس | `http://localhost:8001/health` |

## عیب‌یابی سریع

**خطای `ERR_CONNECTION_REFUSED` در مرورگر**
فرانت‌اند یا بک‌اند در حال اجرا نیست. مطمئن شوید `npm run dev` در پوشهٔ
`frontend` و `python start_server.py` (یا `uvicorn`) در پوشهٔ `src/backend`
در حال اجرا هستند.

**پورت اشغال است**
```powershell
netstat -ano | findstr ":8001"
taskkill /PID <PID> /F
```

**اتصال به دیتابیس برقرار نمی‌شود**
از اجرا بودن PostgreSQL و صحت `DATABASE_URL` (یا متغیرهای `DB_*`) در فایل
`.env` مطمئن شوید. در صورت مواجهه با خطای عدم تطابق رمز عبور، به
`FIX_DB_PASSWORD.md` مراجعه کنید.

**خطای `SECRET_KEY` هنگام اجرا**
بک‌اند بدون یک `SECRET_KEY` صریح و غیر پیش‌فرض اجرا نمی‌شود (این رفتار عمدی
است — به `SECRET_KEY_SECURITY_FIX.md` مراجعه کنید). با دستور زیر یکی بسازید:
```bash
python src/backend/scripts/generate_secret_key.py
```

**خطای Module Not Found یا `node_modules` خراب**
```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
```

## مطالعهٔ بیشتر

- [`DASHBOARD_COMPLETE_GUIDE_FA.md`](DASHBOARD_COMPLETE_GUIDE_FA.md) — تور کامل صفحات داشبورد
- [`SETUP.md`](SETUP.md) — نسخهٔ انگلیسی این راهنما با جزئیات بیشتر (شامل اجرای مستقل Producer/Consumer)
