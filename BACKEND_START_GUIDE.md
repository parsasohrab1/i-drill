# 🚀 راهنمای سریع راه‌اندازی Backend

## مشکل: ERR_CONNECTION_REFUSED

اگر خطای `ERR_CONNECTION_REFUSED` می‌بینید، یعنی backend در حال اجرا نیست.

## راه‌حل سریع

### روش 1: استفاده از اسکریپت خودکار (توصیه می‌شود)

```powershell
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\i-drill"
.\START_SERVICES.ps1
```

این اسکریپت:
- ✅ Docker Desktop را بررسی و راه‌اندازی می‌کند
- ✅ سرویس‌های Docker (PostgreSQL, Kafka, Redis, MLflow) را راه‌اندازی می‌کند
- ✅ Backend را روی پورت 8001 راه‌اندازی می‌کند
- ✅ Frontend را روی پورت 3001 راه‌اندازی می‌کند

### روش 2: راه‌اندازی دستی

#### گام 1: راه‌اندازی Docker Desktop
1. Docker Desktop را از Start Menu باز کنید
2. صبر کنید تا کاملاً راه‌اندازی شود (آیکون در system tray سبز شود)

#### گام 2: راه‌اندازی سرویس‌های Docker
```powershell
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\i-drill"
docker-compose up -d
```

#### گام 3: راه‌اندازی Backend
```powershell
cd src\backend
python start_server.py
```

**⚠️ مهم:** این پنجره را باز نگه دارید!

#### گام 4: راه‌اندازی Frontend (در پنجره جدید)
```powershell
cd frontend
npm run dev
```

**⚠️ مهم:** این پنجره را هم باز نگه دارید!

## بررسی وضعیت

### بررسی پورت‌ها
```powershell
netstat -ano | findstr ":8001 :3001 :5432 :9092"
```

### بررسی Docker Containers
```powershell
docker ps
```

### بررسی Backend Health
باز کردن در مرورگر:
```
http://localhost:8001/health
```

یا با curl:
```powershell
curl http://localhost:8001/health
```

## مشکلات متداول

### مشکل 1: Docker Desktop اجرا نمی‌شود
**راه‌حل:**
- Docker Desktop را از Start Menu باز کنید
- اگر نصب نیست، از [docker.com](https://www.docker.com/products/docker-desktop) دانلود کنید

### مشکل 2: پورت 8001 در حال استفاده است
**راه‌حل:**
```powershell
# پیدا کردن پروسس
netstat -ano | findstr ":8001"

# متوقف کردن پروسس (PID را از خروجی بالا بگیرید)
taskkill /PID <PID> /F
```

### مشکل 3: خطای Database Connection
**راه‌حل:**
1. بررسی کنید Docker services در حال اجرا هستند:
   ```powershell
   docker-compose ps
   ```
2. اگر نیستند، راه‌اندازی کنید:
   ```powershell
   docker-compose up -d
   ```
3. صبر کنید 15-20 ثانیه تا سرویس‌ها آماده شوند

### مشکل 4: خطای Environment Variables
**راه‌حل:**
1. بررسی کنید فایل `.env` وجود دارد:
   ```powershell
   Test-Path .env
   ```
2. اگر نیست، از template کپی کنید:
   ```powershell
   Copy-Item docker-compose.env.example .env
   ```
3. فایل `.env` را ویرایش کنید و رمزهای عبور را تنظیم کنید:
   - `POSTGRES_PASSWORD` (حداقل 16 کاراکتر)
   - `DB_PASSWORD` (باید با POSTGRES_PASSWORD یکسان باشد)
   - `SECRET_KEY` (حداقل 32 کاراکتر)
   - `DEFAULT_ADMIN_PASSWORD` (حداقل 12 کاراکتر)

## دسترسی به سرویس‌ها

بعد از راه‌اندازی موفق:

- **Frontend Dashboard:** http://localhost:3001
- **Backend API Docs:** http://localhost:8001/docs
- **Backend Health:** http://localhost:8001/health
- **MLflow UI:** http://localhost:5000

## نکات مهم

1. ⚠️ **همیشه Docker Desktop را قبل از backend راه‌اندازی کنید**
2. ⚠️ **پنجره‌های PowerShell را باز نگه دارید** - بستن آن‌ها سرویس‌ها را متوقف می‌کند
3. ⚠️ **برای توقف سرویس‌ها:** Ctrl+C در پنجره‌های PowerShell یا بستن پنجره‌ها
4. ⚠️ **برای توقف Docker services:** `docker-compose down`

## کمک بیشتر

اگر مشکل حل نشد:
1. لاگ‌های Docker را بررسی کنید: `docker-compose logs`
2. لاگ‌های Backend را در پنجره PowerShell بررسی کنید
3. فایل `QUICK_FIX_CONNECTION_REFUSED.md` را مطالعه کنید

