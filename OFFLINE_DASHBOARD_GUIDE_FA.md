# راهنمای داشبورد آفلاین i-Drill
## اجرای داشبورد بدون اتصال اینترنت و با به‌روزرسانی لایو

---

## ✅ شما چه دریافت می‌کنید؟

یک **داشبورد کامل آفلاین** با:
- ✨ اجرای بدون اتصال اینترنت (بعد از بارگذاری اول)
- 🔄 به‌روزرسانی لایو (تغییرات فوری)
- 🐳 تمام سرویس‌ها در Docker (منطقی و ایزوله)
- 📱 رابط کاربری React
- ⚙️ Backend FastAPI
- 💾 PostgreSQL Database
- 🚀 Redis Cache

---

## 🚀 شروع سریع (30 ثانیه)

### Windows (PowerShell):
```powershell
.\start_offline_quick.ps1
```

### Linux/macOS (Bash):
```bash
chmod +x start_offline_quick.sh
./start_offline_quick.sh
```

**سپس این URL را باز کنید:**
```
http://localhost:3001
```

---

## 📊 معماری

```
رایانه شما
    ├── 🎨 داشبورد (3001)
    ├── ⚙️ API (8001)
    ├── 💾 Database (5432)
    └── ⚡ Cache (6379)
```

تمام سرویس‌ها **خودکار** شروع می‌شوند و باهم متصل می‌گردند.

---

## 🌐 دسترسی

| بخش | آدرس |
|-----|------|
| **داشبورد** | http://localhost:3001 |
| **مستندات API** | http://localhost:8001/docs |
| **پایگاه داده** | localhost:5432 |
| **حافظه موقت** | localhost:6379 |

---

## 🔄 به‌روزرسانی لایو (Live Reload)

تغییرات شما **به صورت خودکار** اعمال می‌شوند:

✅ ویرایش فایل `frontend/src/*` → مرورگر بروزرسانی می‌شود  
✅ ویرایش `src/backend/*` → API بروزرسانی می‌شود  
✅ تغییر تنظیمات `src/backend/config/*` → فوری اعمال می‌شود  

**نیازی به توقف/شروع دوباره نیست!**

---

## 🛑 توقف سرویس‌ها

### همه سرویس‌ها:
```bash
docker compose -f docker-compose.offline.yml down
```

### با حفظ داده‌های پایگاه داده:
```bash
# صرفاً متوقف کنید (بدون حذف)
docker compose -f docker-compose.offline.yml down

# دوباره شروع کنید (داده‌ها باقی می‌مانند)
docker compose -f docker-compose.offline.yml up -d
```

### پاک‌سازی کامل:
```bash
docker compose -f docker-compose.offline.yml down -v
```

---

## 📋 فایل‌های ایجاد شده

| فایل | توضیح |
|-----|-------|
| `docker-compose.offline.yml` | پیکربندی Docker |
| `frontend/Dockerfile` | تصویر Frontend |
| `.dockerignore` | بهینه‌سازی |
| `start_offline_quick.ps1` | راه‌اندازی Windows |
| `start_offline_quick.sh` | راه‌اندازی Linux/macOS |

---

## 📊 نظارت

### وضعیت سرویس‌ها:
```bash
docker compose -f docker-compose.offline.yml ps
```

### دیدن لاگ‌های زنده:
```bash
# همه لاگ‌ها
docker compose -f docker-compose.offline.yml logs -f

# فقط Backend
docker compose -f docker-compose.offline.yml logs -f fastapi

# فقط Frontend
docker compose -f docker-compose.offline.yml logs -f frontend

# فقط Database
docker compose -f docker-compose.offline.yml logs -f postgres
```

### مصرف منابع:
```bash
docker stats
```

---

## 🔧 حل مشکلات

### خطا: "Port already in use"
```bash
# Windows: قطع برنامه استفاده‌کننده از پورت
netstat -ano | findstr :3001
taskkill /PID [PID] /F

# Linux/macOS:
lsof -i :3001
kill -9 [PID]
```

### خطا: "Cannot connect to database"
```bash
# دوباره ساخت
docker compose -f docker-compose.offline.yml up --build --force-recreate
```

### خطا: "Out of Memory"
```bash
# پاک‌سازی Docker
docker system prune -a --volumes

# Docker Desktop → Settings → Resources → بیشتر RAM
```

### سرویس‌ها شروع نمی‌شوند
```bash
# بررسی لاگ‌ها
docker compose -f docker-compose.offline.yml logs

# راه‌اندازی دوباره
docker compose -f docker-compose.offline.yml restart
```

---

## 💾 پایداری داده‌ها

| بخش | نوع ذخیره‌سازی | پایدار؟ |
|-----|-----------|---------|
| پایگاه داده | Volume | ✅ بله |
| Cache | Volume | ✅ بله |
| کد | Bind Mount | ✅ بله |

**نکته:** داده‌های پایگاه داده تا زمانی که `down -v` استفاده نکنید باقی می‌مانند.

---

## 🎯 تست کردن

### 1️⃣ تست Frontend:
- ویرایش کنید: `frontend/src/App.jsx`
- تغییر خودکار در مرورگر نمایش داده می‌شود

### 2️⃣ تست Backend:
- رفتن به: http://localhost:8001/docs
- کلیک روی هر API endpoint و تست کنید

### 3️⃣ تست Database:
```bash
# اتصال به PostgreSQL
psql -h localhost -U drill_user -d drilling_db

# یا از برنامه مدیریتی استفاده کنید:
# pgAdmin, DBeaver, VS Code Extension
```

---

## 🌐 آفلاین بعد از اولین بارگذاری

این تنظیم **فقط در اولین بار** نیاز به اینترنت دارد تا تصاویر پایه را دانلود کند:

- python:3.12-slim ✓
- node:20-alpine ✓
- postgres:16-alpine ✓
- redis:7.4-alpine ✓

**بعد از آن؟** ❌ **اینترنت لازم نیست!**

تصاویر در رایانه شما کش شده‌اند و همیشه دسترس‌پذیر هستند.

---

## ⚙️ تنظیمات اضافی

### تغییر پورت‌ها:
فایل `docker-compose.offline.yml` را ویرایش کنید:
```yaml
fastapi:
  ports:
    - "8002:8001"    # ← تغیر پورت Backend

frontend:
  ports:
    - "3002:5173"    # ← تغیر پورت Frontend
```

### محدود کردن حافظه:
```yaml
fastapi:
  deploy:
    resources:
      limits:
        memory: 2G     # حداکثر 2GB
```

### فعال‌سازی HTTPS:
```bash
# ایجاد گواهینامه
openssl req -x509 -newkey rsa:4096 -keyout key.pem -out cert.pem -days 365 -nodes

# سپس در docker-compose.offline.yml اضافه کنید
```

---

## 🔐 امنیت

فایل `.env` حاوی اطلاعات حساس است.

### برای تولید:
- ✅ تغیر تمام رمزعبورها
- ✅ استفاده از SECRET_KEY قوی (32+ حرف)
- ✅ نگفتن `.env` به Git
- ✅ استفاده از مدیریت‌کننده Secrets

---

## 📋 دستورات سریع

```bash
# شروع
docker compose -f docker-compose.offline.yml up -d

# توقف
docker compose -f docker-compose.offline.yml down

# لاگ‌ها
docker compose -f docker-compose.offline.yml logs -f

# وضعیت
docker compose -f docker-compose.offline.yml ps

# راه‌اندازی دوباره
docker compose -f docker-compose.offline.yml restart
```

---

## ❓ سوالات متداول

**Q: تغییرات من نمایش داده نمی‌شود؟**  
A: مرورگر را refresh کنید (F5) و لاگ‌ها را بررسی کنید.

**Q: آیا اینترنت همیشه لازم است؟**  
A: فقط برای اولین بارگذاری تصاویر. بعد؟ خیر!

**Q: میتوانم از VM استفاده کنم؟**  
A: بله، تا زمانی که Docker نصب باشد.

**Q: آیا می‌توانم داده‌هایم را پشتیبان‌گیری کنم؟**  
A: بله:
```bash
docker compose -f docker-compose.offline.yml exec postgres pg_dump -U drill_user drilling_db > backup.sql
```

---

## ✨ اگر کمک لازم است

1. لاگ‌ها را بررسی کنید
2. سرویس‌ها را راه‌اندازی دوباره کنید
3. صبر کنید تا سرویس‌ها آماده شوند (30 ثانیه)
4. مرورگر را صاف کنید (Clear Cache)

---

**حالا شروع کنید! 🚀**

```powershell
.\start_offline_quick.ps1
```

یا

```bash
./start_offline_quick.sh
```
