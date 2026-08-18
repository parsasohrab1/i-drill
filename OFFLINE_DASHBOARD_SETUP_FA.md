# 🚀 راهنمای اجرای داشبورد آفلاین i-Drill (Docker)

## چیست این روش؟
یک محیط کامل **بدون اتصال به اینترنت** برای اجرای داشبورد در لایو.

---

## 📋 پیش‌نیازها
- ✅ Docker Desktop نصب شده
- ✅ Docker Compose فعال
- ✅ 4GB حافظه در دسترس

---

## 🎯 روش سریع (یک دستور)

### Windows PowerShell:
```powershell
.\start_offline_dashboard.ps1
```

### Linux/macOS:
```bash
docker compose -f docker-compose.offline.yml up --build -d
```

---

## 📱 دسترسی به داشبورد

| سرویس | آدرس | توضیح |
|-------|------|-------|
| **داشبورد** | http://localhost:3001 | رابط کاربری لایو |
| **API** | http://localhost:8001/docs | مستندات FastAPI |
| **پایگاه داده** | localhost:5432 | PostgreSQL |
| **کش** | localhost:6379 | Redis |

---

## 🛑 توقف سرویس‌ها

### Windows PowerShell:
```powershell
docker compose -f docker-compose.offline.yml down
```

### Linux/macOS:
```bash
docker compose -f docker-compose.offline.yml down
```

---

## 📊 مشاهده لاگ‌ها

```bash
# همه لاگ‌ها
docker compose -f docker-compose.offline.yml logs -f

# لاگ‌های خاص
docker compose -f docker-compose.offline.yml logs -f fastapi
docker compose -f docker-compose.offline.yml logs -f frontend
docker compose -f docker-compose.offline.yml logs -f postgres
```

---

## 🔧 تنظیمات محیط (.env)

فایل `.env` خودکار ایجاد می‌شود. برای تولید:

```env
POSTGRES_DB=drilling_db
POSTGRES_USER=drill_user
POSTGRES_PASSWORD=drill_password_secure_change_me
SECRET_KEY=dev-secret-key-1234567890123456789012
DEFAULT_ADMIN_PASSWORD=admin123456
```

---

## 💡 حل مشکلات

### خطای "Port already in use"
```bash
# تغیر پورت در docker-compose.offline.yml
# یا بستن برنامه‌های دیگر
```

### خطای حافظه
```bash
docker system prune -a  # پاک‌سازی فضای Docker
```

### محتوایی بارگذاری نمی‌شود
```bash
docker compose -f docker-compose.offline.yml restart frontend
```

---

## 🎨 مزایای این روش

✅ **آفلاین** - بدون نیاز به اتصال اینترنت  
✅ **داشبورد لایو** - تغییرات به صورت فوری اعمال می‌شود  
✅ **ایزوله** - سیستم شما متاثر نمی‌شود  
✅ **قابل اجرا** - یک دستور برای شروع  

---

## 📝 ساختار Docker

```
i-Drill (Offline)
├── FastAPI Backend (8001) → PostgreSQL + Redis
├── React Frontend (3001)
├── PostgreSQL (5432)
└── Redis (6379)
```

تمام سرویس‌ها **خودکار** شروع و متصل می‌شوند.

---

## 🚀 ادامه کار

بعد از اجرا:
1. داشبورد را در http://localhost:3001 باز کنید
2. تغییرات کد به صورت لایو اعمال می‌شود
3. API را در http://localhost:8001/docs تست کنید
