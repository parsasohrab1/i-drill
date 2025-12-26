# 🚀 راهنمای کامل داشبورد i-Drill

**تاریخ به‌روزرسانی:** 2025-01-XX  
**نسخه:** 2.0.0  
**وضعیت:** ✅ آماده استفاده

---

## 📍 مسیرهای پروژه

### مسیر اصلی پروژه:
```
C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill
```

### مسیر Frontend:
```
C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\frontend
```

### مسیر Backend:
```
C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\src\backend
```

---

## 🎨 طراحی داشبورد (i-Drill - اتوماسیون هوشمند حفاری)

### ویژگی‌های طراحی:
- ✅ **Sidebar راست** با گرادیان سبز (`#8BC34A` به `#689F38`)
- ✅ **پس‌زمینه مشکی** برای محتوای اصلی
- ✅ **منوی چند سطحی** با قابلیت expand/collapse
- ✅ **12 آیتم منو** شامل:
  - display (با submenu: Gauge, SENSOR, REAL_TIME_M)
  - check list
  - Alarm Systems
  - Control
  - Graph_Analysis
  - 3D_Analysis_OP
  - REAL_TIME_OP
  - Reporting
  - Connection
  - Data Loggers
  - Databases
  - PDM

---

## 🚀 راه‌اندازی سریع

### روش 1: استفاده از اسکریپت (پیشنهادی)

```powershell
# رفتن به مسیر اصلی پروژه
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill"

# اجرای اسکریپت که هم Backend و هم Frontend را راه‌اندازی می‌کند
.\start_live_dashboard.ps1
```

این اسکریپت به صورت خودکار:
- ✅ Backend را روی پورت **8001** راه‌اندازی می‌کند
- ✅ Frontend را روی پورت **3001** راه‌اندازی می‌کند

---

### روش 2: راه‌اندازی دستی

#### راه‌اندازی Frontend:

```powershell
# 1. رفتن به مسیر Frontend
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\frontend"

# 2. نصب Dependencies (فقط یک بار)
npm install

# 3. راه‌اندازی Frontend
npm run dev
```

**نکته:** پس از اجرا، Frontend روی پورت **3001** در دسترس است.

---

#### راه‌اندازی Backend:

```powershell
# 1. رفتن به مسیر Backend
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\src\backend"

# 2. نصب Dependencies (فقط یک بار)
pip install -r requirements_backend.txt

# 3. راه‌اندازی Backend
python start_server.py
```

**نکته:** پس از اجرا، Backend روی پورت **8001** در دسترس است.

---

## 🌐 URL های دسترسی

### Frontend URLs (پورت 3001):

| صفحه | URL | توضیحات |
|------|-----|---------|
| **صفحه اصلی** | `http://localhost:3001/` | Real-Time Monitoring |
| **Real-Time Monitoring** | `http://localhost:3001/realtime` | مانیتورینگ لحظه‌ای |
| **Admin Dashboard** | `http://localhost:3001/dashboard` | داشبورد ادمین |
| **Engineer Dashboard** | `http://localhost:3001/engineer` | داشبورد مهندس |
| **Gauge Page** | `http://localhost:3001/display/gauge` | نمایش Gauge های دایره‌ای و خطی |
| **Sensor Page** | `http://localhost:3001/display/sensor` | آنالیز سنسور و نمودارها |
| **Control Page** | `http://localhost:3001/display/control` | کنترل عملیات و Threshold |
| **RPM Page** | `http://localhost:3001/display/rpm` | پارامترهای RPM و Torque |
| **Historical Data** | `http://localhost:3001/historical` | داده‌های تاریخی |
| **Predictions** | `http://localhost:3001/predictions` | پیش‌بینی‌ها |
| **Maintenance** | `http://localhost:3001/maintenance` | نگهداری |
| **Reporting** | `http://localhost:3001/reporting` | گزارش‌گیری |

---

### Backend URLs (پورت 8001):

| سرویس | URL | توضیحات |
|--------|-----|---------|
| **API Server** | `http://localhost:8001` | سرور اصلی API |
| **API Documentation (Swagger)** | `http://localhost:8001/docs` | مستندات Swagger UI |
| **API Documentation (ReDoc)** | `http://localhost:8001/redoc` | مستندات ReDoc |
| **Health Check** | `http://localhost:8001/health` | بررسی سلامت سرور |

---

## 📋 دستورات کامل (کپی و پیست کنید)

### راه‌اندازی Frontend:

```powershell
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\frontend"
npm install
npm run dev
```

### راه‌اندازی Backend:

```powershell
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\src\backend"
pip install -r requirements_backend.txt
python start_server.py
```

---

## 🎯 صفحات اصلی داشبورد

### 1. صفحه Gauge (`/display/gauge`)
- **ویژگی‌ها:**
  - Frequency Section (amplitude, frequence)
  - Pressure Sections (Absolute, Static, Dynamic)
  - Pressure Linear Gauges (P_C, P_T)
  - Temperature Section (7 gauge خطی)
  - Viscosity Section (3 gauge خطی)
- **داده‌ها:** Real-time با آپدیت هر 1 ثانیه

### 2. صفحه Sensor (`/display/sensor`)
- **ویژگی‌ها:**
  - Noise Signal Chart
  - Distribution Histogram
  - FFT Spectrum
  - Statistics Panel (Mean, Std Deviation, Peak-to-Peak, RMS, SNR, Noise Floor)
- **کنترل‌ها:** دکمه START/PAUSE

### 3. صفحه Control (`/display/control`)
- **ویژگی‌ها:**
  - RUN CONTROLS (START, PAUSE, STOP, EMERGENCY STOP)
  - THRESHOLD SETTINGS (6 پارامتر: WOB, RPM, Torque, Pressure, Flow Rate, Temperature)
  - Runtime Info
- **قابلیت‌ها:** تنظیم Min/Max برای هر پارامتر

### 4. صفحه RPM (`/display/rpm`)
- **ویژگی‌ها:**
  - RPM Gauge (0-200 rpm) - آبی
  - Torque Gauge (0-40 kft-lbs) - سبز
  - Pressure Gauge (0-5000 psi) - زرد
  - WOB Linear Gauge - بنفش
  - ROP Linear Gauge - صورتی
  - Temperature Display
  - Performance Indicators
  - Alarms & Warnings Panel

---

## 🔧 نیازمندی‌ها

### Frontend:
- **Node.js:** نسخه 18+ 
- **npm:** نسخه 9+
- **پورت:** 3001 (قابل تغییر در `vite.config.ts`)

### Backend:
- **Python:** نسخه 3.12+
- **PostgreSQL:** نسخه 12+ (برای دیتابیس)
- **Docker:** (اختیاری - برای Kafka, Redis, MLflow)
- **پورت:** 8001

---

## 🐛 عیب‌یابی

### مشکل: ERR_CONNECTION_REFUSED

**علت:** Frontend یا Backend در حال اجرا نیست.

**راه‌حل:**
1. بررسی کنید که `npm run dev` در پوشه `frontend` اجرا شده باشد
2. بررسی کنید که `python start_server.py` در پوشه `src\backend` اجرا شده باشد
3. بررسی پورت‌ها:
   ```powershell
   netstat -ano | findstr ":3001 :8001"
   ```

---

### مشکل: پورت در حال استفاده است

**راه‌حل:**
```powershell
# پیدا کردن پروسس
netstat -ano | findstr ":3001"

# متوقف کردن پروسس (PID را از خروجی بالا بگیرید)
taskkill /PID <PID> /F
```

---

### مشکل: npm is not recognized

**راه‌حل:**
1. Node.js را از [nodejs.org](https://nodejs.org) نصب کنید
2. PowerShell را ببندید و دوباره باز کنید
3. بررسی کنید:
   ```powershell
   node --version
   npm --version
   ```

---

### مشکل: module not found

**راه‌حل:**
```powershell
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\frontend"
Remove-Item -Recurse -Force node_modules
Remove-Item package-lock.json
npm install
npm run dev
```

---

## 📊 ساختار فایل‌های مهم

### Frontend:
```
frontend/
├── src/
│   ├── App.tsx                    # Routes اصلی
│   ├── components/
│   │   ├── Layout/
│   │   │   └── NewLayout.tsx     # Sidebar راست i-Drill style
│   │   └── Gauges/
│   │       ├── CircularGauge.tsx  # Gauge دایره‌ای
│   │       └── LinearGauge.tsx    # Gauge خطی
│   └── pages/
│       ├── Gauge/
│       │   └── GaugePage.tsx      # صفحه Gauge
│       ├── Sensor/
│       │   └── SensorPage.tsx     # صفحه Sensor
│       ├── Control/
│       │   └── ControlPage.tsx    # صفحه Control
│       └── RPM/
│           └── RPMPage.tsx        # صفحه RPM
└── vite.config.ts                 # تنظیمات Vite (پورت 3001)
```

### Backend:
```
src/backend/
├── app.py                         # فایل اصلی FastAPI
├── start_server.py                # فایل راه‌اندازی
├── requirements_backend.txt       # Dependencies
├── api/
│   └── routes/                    # مسیرهای API
└── services/                      # سرویس‌های بک‌اند
```

---

## 🎨 رنگ‌بندی i-Drill Style

### Sidebar:
- **Background:** `linear-gradient(to bottom, #8BC34A, #689F38)`
- **Header:** `linear-gradient(to right, #7CB342, #8BC34A)`
- **Active menu:** `#558B2F` با border سفید
- **Submenu:** `#7CB342`
- **Text:** سفید

### Main Content:
- **Background:** `#000` (مشکی)
- **Text:** `#fff` (سفید)
- **Cards:** `#1F2937` (Gray-800)

### Gauges:
- **Background:** `#1a1a1a`
- **Fill/Value:** `#4CAF50` (سبز)
- **Needle:** `#fff` (سفید)

---

## ✅ چک‌لیست راه‌اندازی

### قبل از شروع:
- [ ] Node.js 18+ نصب شده
- [ ] Python 3.12+ نصب شده
- [ ] npm نصب شده
- [ ] pip نصب شده

### راه‌اندازی:
- [ ] Dependencies Frontend نصب شده (`npm install`)
- [ ] Dependencies Backend نصب شده (`pip install -r requirements_backend.txt`)
- [ ] Frontend در حال اجرا است (`npm run dev`)
- [ ] Backend در حال اجرا است (`python start_server.py`)

### بررسی:
- [ ] `http://localhost:3001/` باز می‌شود
- [ ] `http://localhost:8001/docs` باز می‌شود
- [ ] Sidebar راست سبز نمایش داده می‌شود
- [ ] منوی چند سطحی کار می‌کند

---

## 📞 پشتیبانی

### در صورت مشکل:
1. بررسی کنید که تمام نیازمندی‌ها نصب شده باشند
2. بررسی کنید که پورت‌ها آزاد باشند
3. لاگ‌های ترمینال را بررسی کنید
4. فایل‌های `.env` را بررسی کنید

---

## 🔄 به‌روزرسانی

**آخرین به‌روزرسانی:** 2025-01-XX  
**نسخه:** 2.0.0  
**تغییرات:**
- ✅ پیاده‌سازی i-Drill dashboard برای اتوماسیون هوشمند حفاری
- ✅ Sidebar راست با منوی چند سطحی
- ✅ اضافه شدن تمام route های صفحات
- ✅ بهبود UI/UX

---

## 📝 یادداشت‌های مهم

1. **پورت Frontend:** طبق `vite.config.ts` روی **3001** تنظیم شده است
2. **پورت Backend:** روی **8001** تنظیم شده است
3. **مسیرها:** همیشه از کوتیشن استفاده کنید (`"..."`) برای مسیرهای دارای فاصله
4. **Dependencies:** بعد از هر `git pull` ممکن است نیاز به `npm install` باشد

---

**موفق باشید! 🚀**

---

*این راهنما به صورت خودکار به‌روزرسانی می‌شود. برای آخرین نسخه، همیشه این فایل را بررسی کنید.*

