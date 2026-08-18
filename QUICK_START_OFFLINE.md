# 🚀 Quick Start - داشبورد آفلاین i-Drill

## یک دستور برای شروع

### Windows:
```powershell
.\start_offline_quick.ps1
```

### Linux/macOS:
```bash
bash start_offline_quick.sh
```

---

## ✨ بعد از شروع (2-3 دقیقه):

1. **داشبورد**: http://localhost:3001
2. **API Docs**: http://localhost:8001/docs
3. **Database**: postgresql://drill_user@localhost:5432/drilling_db

---

## دستورات مهم

| دستور | توضیح |
|-------|--------|
| `docker compose -f docker-compose.offline.yml ps` | وضعیت سرویس‌ها |
| `docker compose -f docker-compose.offline.yml logs -f` | لاگ‌های لایو |
| `docker compose -f docker-compose.offline.yml down` | توقف |
| `docker compose -f docker-compose.offline.yml restart` | راه‌اندازی دوباره |

---

## فایل‌های راهنما

- 📖 **OFFLINE_DASHBOARD_GUIDE_FA.md** - راهنمای کامل فارسی
- 📖 **OFFLINE_DASHBOARD_MANUAL_EN.md** - راهنمای کامل انگلیسی
- 📋 **docker-compose.offline.yml** - پیکربندی Docker

---

## 🎯 نکات مهم

✅ **آفلاین** - بعد از بارگذاری اول، اینترنت لازم نیست  
✅ **لایو** - تغییرات کد فوری اعمال می‌شوند  
✅ **ایزوله** - تمام سرویس‌ها در Container  
✅ **ساده** - یک دستور برای شروع  

---

**شروع کنید! 🎉**
