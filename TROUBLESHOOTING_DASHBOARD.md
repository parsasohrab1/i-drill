# 🔧 راهنمای عیب‌یابی Dashboard

## مشکل: ERR_CONNECTION_REFUSED

اگر با خطای `ERR_CONNECTION_REFUSED` مواجه شدید، این راهنما کمک می‌کند.

---

## ✅ روش 1: استفاده از Docker (توصیه می‌شود)

### پیش‌نیاز:
- Docker Desktop باید **در حال اجرا** باشد

### مراحل:

```powershell
# 1. رفتن به پوشه پروژه
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\i-drill"

# 2. بررسی Docker
docker --version
docker info

# 3. راه‌اندازی
docker-compose up -d

# 4. بررسی وضعیت
docker-compose ps
```

### دسترسی:
- Dashboard: http://localhost:5173
- API: http://localhost:8001/docs

---

## ✅ روش 2: راه‌اندازی دستی

### مرحله 1: نصب وابستگی‌های Backend

```powershell
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\i-drill\src\backend"

# نصب وابستگی‌ها
pip install -r ../../requirements/backend.txt

# یا نصب دستی
pip install fastapi uvicorn python-dotenv sqlalchemy psycopg2-binary
```

### مرحله 2: نصب وابستگی‌های Frontend

```powershell
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\i-drill\frontend"

# نصب وابستگی‌ها
npm install
```

### مرحله 3: راه‌اندازی Backend

```powershell
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\i-drill\src\backend"

# راه‌اندازی
python start_server.py
```

**نکته:** اگر خطای اتصال به پایگاه داده دیدید، Backend می‌تواند بدون PostgreSQL در حالت محدود اجرا شود.

### مرحله 4: راه‌اندازی Frontend (در پنجره جدید)

```powershell
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\i-drill\frontend"

# راه‌اندازی
npm run dev
```

---

## 🔍 عیب‌یابی مشکلات رایج

### مشکل 1: "ModuleNotFoundError"

**خطا:**
```
ModuleNotFoundError: No module named 'fastapi'
```

**راه‌حل:**
```powershell
pip install fastapi uvicorn python-dotenv
```

### مشکل 2: "Port already in use"

**خطا:**
```
Address already in use
```

**راه‌حل:**
```powershell
# بستن فرآیند استفاده‌کننده از پورت
# برای پورت 8001:
$process = Get-NetTCPConnection -LocalPort 8001 | Select-Object -ExpandProperty OwningProcess
Stop-Process -Id $process -Force

# برای پورت 5173:
$process = Get-NetTCPConnection -LocalPort 5173 | Select-Object -ExpandProperty OwningProcess
Stop-Process -Id $process -Force
```

### مشکل 3: "Database connection error"

**خطا:**
```
could not connect to server
```

**راه‌حل:**
- Backend می‌تواند بدون PostgreSQL اجرا شود (حالت محدود)
- برای استفاده کامل، PostgreSQL نیاز است:
  ```powershell
  # با Docker
  docker run --name postgres-idrill -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=drilling_db -p 5432:5432 -d postgres:15
  ```

### مشکل 4: "npm: command not found"

**راه‌حل:**
- Node.js را نصب کنید: https://nodejs.org/
- یا از nvm استفاده کنید

### مشکل 5: "Python: command not found"

**راه‌حل:**
- Python 3.12+ را نصب کنید: https://www.python.org/
- مطمئن شوید Python در PATH است

---

## 📋 چک‌لیست بررسی

قبل از راه‌اندازی، این موارد را بررسی کنید:

- [ ] Python نصب شده است (`python --version`)
- [ ] Node.js نصب شده است (`node --version`)
- [ ] وابستگی‌های Backend نصب شده‌اند
- [ ] وابستگی‌های Frontend نصب شده‌اند (`npm install`)
- [ ] پورت‌های 8001 و 5173 آزاد هستند
- [ ] Docker Desktop در حال اجرا است (اگر از Docker استفاده می‌کنید)

---

## 🚀 راه‌اندازی سریع با اسکریپت

```powershell
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\i-drill"
.\start_live_dashboard.ps1
```

این اسکریپت هر دو سرویس را در پنجره‌های جداگانه راه‌اندازی می‌کند.

---

## 📞 بررسی وضعیت

```powershell
# بررسی پورت‌ها
Get-NetTCPConnection -LocalPort 8001,5173 -State Listen

# بررسی فرآیندها
Get-Process python,node | Where-Object {$_.Path -like "*i-drill*"}

# تست اتصال
Invoke-WebRequest -Uri "http://localhost:8001/api/v1/health"
Invoke-WebRequest -Uri "http://localhost:5173"
```

---

## 💡 نکات مهم

1. **پنجره‌های PowerShell را باز نگه دارید** - بستن آن‌ها سرویس‌ها را متوقف می‌کند
2. **برای توقف**: در هر پنجره `Ctrl+C` بزنید
3. **بررسی لاگ‌ها**: اگر خطایی دیدید، پیام خطا را در پنجره PowerShell بررسی کنید
4. **اولویت**: اگر Docker در دسترس است، از روش 1 استفاده کنید

---

## 🆘 اگر مشکل حل نشد

1. پنجره‌های PowerShell را بررسی کنید و خطاها را کپی کنید
2. بررسی کنید که تمام وابستگی‌ها نصب شده‌اند
3. مطمئن شوید پورت‌ها آزاد هستند
4. از Docker استفاده کنید (روش 1)

