# ✅ حل مشکل DB_PASSWORD

## مشکل
```
ValueError: DB_PASSWORD environment variable must be set.
```

## ✅ راه‌حل انجام شده
`DB_PASSWORD` به فایل `.env` اضافه شد:
- `DB_PASSWORD=postgres`
- `DB_USER=postgres`
- `DB_NAME=drilling_db`
- `DB_HOST=localhost`
- `DB_PORT=5432`

## ⚠️ مشکل بعدی: PostgreSQL در حال اجرا نیست

Backend به PostgreSQL نیاز دارد. دو راه‌حل:

### گزینه 1: راه‌اندازی PostgreSQL با Docker (سریع)

```powershell
# راه‌اندازی PostgreSQL
docker run --name postgres-idrill `
  -e POSTGRES_PASSWORD=postgres `
  -e POSTGRES_DB=drilling_db `
  -p 5432:5432 `
  -d postgres:15

# بررسی وضعیت
docker ps | findstr postgres
```

### گزینه 2: استفاده از Docker Compose (توصیه می‌شود)

```powershell
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\i-drill"

# راه‌اندازی تمام سرویس‌ها (PostgreSQL, Kafka, Redis, MLflow)
docker-compose up -d

# بررسی وضعیت
docker-compose ps
```

### گزینه 3: نصب PostgreSQL محلی

1. دانلود و نصب PostgreSQL از: https://www.postgresql.org/download/windows/
2. ایجاد دیتابیس:
   ```sql
   CREATE DATABASE drilling_db;
   CREATE USER postgres WITH PASSWORD 'postgres';
   GRANT ALL PRIVILEGES ON DATABASE drilling_db TO postgres;
   ```

## 🔄 راه‌اندازی مجدد Backend

پس از راه‌اندازی PostgreSQL:

```powershell
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\i-drill\src\backend"
python start_server.py
```

## ✅ بررسی

```powershell
# بررسی PostgreSQL
docker ps | findstr postgres

# بررسی Backend
Invoke-WebRequest -Uri "http://localhost:8001/api/v1/health"

# بررسی پورت
Get-NetTCPConnection -LocalPort 8001,5432 -State Listen
```

## 📝 نکات

1. **DB_PASSWORD** در `.env` تنظیم شده است
2. **PostgreSQL** باید در حال اجرا باشد
3. **Kafka** اختیاری است (Backend بدون آن هم کار می‌کند)
4. **Redis** اختیاری است

## 🚀 دسترسی

پس از راه‌اندازی:
- **Dashboard**: http://localhost:5173
- **API Docs**: http://localhost:8001/docs
- **Health Check**: http://localhost:8001/api/v1/health

