# 🚀 راهنمای استفاده از اسکریپت START_DASHBOARD_LIVE.ps1

## 📋 معرفی

این اسکریپت به صورت خودکار و با کیفیت بالا، داشبورد i-Drill را راه‌اندازی می‌کند:
- ✅ **بدون نیاز به اینترنت** - از Mock Data استفاده می‌کند
- ✅ **به صورت زنده** - داده‌های Real-time با آپدیت هر 1 ثانیه
- ✅ **کیفیت بالا** - تمام چک‌ها و بررسی‌ها انجام می‌شود
- ✅ **خودکار** - تمام مراحل به صورت خودکار انجام می‌شود

---

## 🚀 نحوه استفاده

### روش 1: دابل کلیک (ساده‌ترین روش)

1. روی فایل `START_DASHBOARD_LIVE.ps1` دابل کلیک کنید
2. اگر خطای Execution Policy گرفتید، دستور زیر را در PowerShell اجرا کنید:
   ```powershell
   Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
   ```

### روش 2: از PowerShell

```powershell
# رفتن به مسیر پروژه
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill"

# اجرای اسکریپت
.\START_DASHBOARD_LIVE.ps1
```

---

## ✨ ویژگی‌های اسکریپت

### 1. بررسی خودکار نیازمندی‌ها
- ✅ Node.js 18+
- ✅ npm
- ✅ Python 3.12+
- ✅ pip

### 2. بررسی و نصب Dependencies
- ✅ بررسی وجود `node_modules` در Frontend
- ✅ نصب خودکار در صورت نیاز
- ✅ بررسی فایل requirements Backend

### 3. بررسی و آزادسازی پورت‌ها
- ✅ بررسی پورت 3001 (Frontend)
- ✅ بررسی پورت 8001 (Backend)
- ✅ آزادسازی خودکار در صورت استفاده

### 4. راه‌اندازی خودکار
- ✅ راه‌اندازی Backend در پنجره جداگانه
- ✅ راه‌اندازی Frontend در پنجره جداگانه
- ✅ بررسی آماده بودن هر سرویس
- ✅ نمایش پیام‌های واضح و رنگی

### 5. باز کردن خودکار مرورگر
- ✅ باز کردن داشبورد در مرورگر پیش‌فرض
- ✅ نمایش تمام URL های مهم

---

## 📊 خروجی اسکریپت

پس از اجرا، اسکریپت:

1. **دو پنجره PowerShell جداگانه** باز می‌کند:
   - پنجره Backend (پورت 8001)
   - پنجره Frontend (پورت 3001)

2. **مرورگر را باز می‌کند** و به داشبورد می‌برد

3. **تمام URL های مهم را نمایش می‌دهد:**
   - صفحه اصلی
   - صفحات Gauge, Sensor, Control, RPM
   - API Documentation
   - Health Check

---

## 🎯 URL های دسترسی

پس از راه‌اندازی، این URL ها در دسترس هستند:

| صفحه | URL |
|------|-----|
| **صفحه اصلی** | `http://localhost:3001/` |
| **Gauge Page** | `http://localhost:3001/display/gauge` |
| **Sensor Page** | `http://localhost:3001/display/sensor` |
| **Control Page** | `http://localhost:3001/display/control` |
| **RPM Page** | `http://localhost:3001/display/rpm` |
| **Real-Time** | `http://localhost:3001/realtime` |
| **API Docs** | `http://localhost:8001/docs` |

---

## 🔧 عیب‌یابی

### مشکل: Execution Policy Error

**خطا:**
```
cannot be loaded because running scripts is disabled on this system
```

**راه‌حل:**
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

---

### مشکل: Node.js یا Python پیدا نشد

**راه‌حل:**
1. Node.js را از [nodejs.org](https://nodejs.org) نصب کنید
2. Python را از [python.org](https://www.python.org) نصب کنید
3. PowerShell را ببندید و دوباره باز کنید

---

### مشکل: پورت در حال استفاده است

**راه‌حل:**
اسکریپت به صورت خودکار سعی می‌کند پورت را آزاد کند. اگر موفق نشد:
```powershell
# پیدا کردن پروسس
netstat -ano | findstr ":3001"
netstat -ano | findstr ":8001"

# متوقف کردن پروسس
taskkill /PID <PID> /F
```

---

### مشکل: Dependencies نصب نمی‌شوند

**راه‌حل:**
```powershell
# برای Frontend
cd frontend
Remove-Item -Recurse -Force node_modules
npm install

# برای Backend
cd src\backend
pip install -r requirements_backend.txt
```

---

## 📝 نکات مهم

1. **پنجره‌ها را باز نگه دارید:** هر دو پنجره PowerShell باید باز بمانند
2. **برای توقف:** در هر پنجره `Ctrl+C` بزنید
3. **بدون اینترنت:** داشبورد با Mock Data کار می‌کند
4. **کیفیت بالا:** تمام داده‌ها Real-time با آپدیت هر 1 ثانیه

---

## 🎨 ویژگی‌های داشبورد

- ✅ **i-Drill design** - Sidebar راست سبز برای اتوماسیون حفاری
- ✅ **Multi-level menu** - منوی چند سطحی
- ✅ **Real-time updates** - آپدیت هر 1 ثانیه
- ✅ **Interactive charts** - نمودارهای تعاملی
- ✅ **Control panel** - پنل کنترل با threshold management

---

## 🔄 به‌روزرسانی

**نسخه:** 2.0.0  
**تاریخ:** 2025-01-XX

**تغییرات:**
- ✅ اضافه شدن بررسی خودکار نیازمندی‌ها
- ✅ نصب خودکار Dependencies
- ✅ آزادسازی خودکار پورت‌ها
- ✅ بررسی آماده بودن سرویس‌ها
- ✅ باز کردن خودکار مرورگر
- ✅ نمایش کامل URL ها

---

## 📞 پشتیبانی

در صورت مشکل:
1. لاگ‌های پنجره‌های PowerShell را بررسی کنید
2. فایل `DASHBOARD_COMPLETE_GUIDE_FA.md` را مطالعه کنید
3. بخش عیب‌یابی را بررسی کنید

---

**موفق باشید! 🚀**

