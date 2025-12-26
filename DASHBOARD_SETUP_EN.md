# 🚀 i-Drill Dashboard Setup Guide

**Last Updated:** 2025-01-XX  
**Version:** 2.0.0  
**Status:** ✅ Ready to Use

---

## 📍 Project Paths

### Main Project Path:
```
C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill
```

### Frontend Path:
```
C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\frontend
```

### Backend Path:
```
C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\src\backend
```

---

## 🚀 Quick Start

### Method 1: Using Script (Recommended)

```powershell
# Navigate to project root
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill"

# Run the startup script
.\start_live_dashboard.ps1
```

This script automatically:
- ✅ Starts Backend on port **8001**
- ✅ Starts Frontend on port **3001**

---

### Method 2: Manual Setup

#### Start Frontend:

```powershell
# 1. Navigate to Frontend directory
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\frontend"

# 2. Install dependencies (one time only)
npm install

# 3. Start Frontend
npm run dev
```

**Note:** After running, Frontend will be available on port **3001**.

---

#### Start Backend:

```powershell
# 1. Navigate to Backend directory
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\src\backend"

# 2. Install dependencies (one time only)
pip install -r requirements_backend.txt

# 3. Start Backend
python start_server.py
```

**Note:** After running, Backend will be available on port **8001**.

---

## 🌐 Access URLs

### Frontend URLs (Port 3001):

| Page | URL | Description |
|------|-----|-------------|
| **Main Page** | `http://localhost:3001/` | Real-Time Monitoring |
| **Real-Time Monitoring** | `http://localhost:3001/realtime` | Live monitoring |
| **Admin Dashboard** | `http://localhost:3001/dashboard` | Admin dashboard |
| **Engineer Dashboard** | `http://localhost:3001/engineer` | Engineer dashboard |
| **Gauge Page** | `http://localhost:3001/display/gauge` | Circular and linear gauges |
| **Sensor Page** | `http://localhost:3001/display/sensor` | Sensor analysis and charts |
| **Control Page** | `http://localhost:3001/display/control` | Operation control and thresholds |
| **RPM Page** | `http://localhost:3001/display/rpm` | RPM and torque parameters |
| **Historical Data** | `http://localhost:3001/historical` | Historical data |
| **Predictions** | `http://localhost:3001/predictions` | Predictions |
| **Maintenance** | `http://localhost:3001/maintenance` | Maintenance |
| **Reporting** | `http://localhost:3001/reporting` | Reporting |

---

### Backend URLs (Port 8001):

| Service | URL | Description |
|---------|-----|-------------|
| **API Server** | `http://localhost:8001` | Main API server |
| **API Documentation (Swagger)** | `http://localhost:8001/docs` | Swagger UI documentation |
| **API Documentation (ReDoc)** | `http://localhost:8001/redoc` | ReDoc documentation |
| **Health Check** | `http://localhost:8001/health` | Server health check |

---

## 🎨 Dashboard Design (i-Drill Intelligent Drilling Automation)

### Design Features:
- ✅ **Right Sidebar** with green gradient (`#8BC34A` to `#689F38`)
- ✅ **Black background** for main content
- ✅ **Multi-level menu** with expand/collapse functionality
- ✅ **12 menu items** including:
  - display (with submenu: Gauge, SENSOR, REAL_TIME_M)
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

## 🔧 Requirements

### Frontend:
- **Node.js:** Version 18+
- **npm:** Version 9+
- **Port:** 3001 (configurable in `vite.config.ts`)

### Backend:
- **Python:** Version 3.12+
- **PostgreSQL:** Version 12+ (for database)
- **Docker:** (Optional - for Kafka, Redis, MLflow)
- **Port:** 8001

---

## 🐛 Troubleshooting

### Issue: ERR_CONNECTION_REFUSED

**Cause:** Frontend or Backend is not running.

**Solution:**
1. Check that `npm run dev` is running in the `frontend` folder
2. Check that `python start_server.py` is running in the `src\backend` folder
3. Check ports:
   ```powershell
   netstat -ano | findstr ":3001 :8001"
   ```

---

### Issue: Port Already in Use

**Solution:**
```powershell
# Find the process
netstat -ano | findstr ":3001"

# Kill the process (get PID from above output)
taskkill /PID <PID> /F
```

---

### Issue: npm is not recognized

**Solution:**
1. Install Node.js from [nodejs.org](https://nodejs.org)
2. Close and reopen PowerShell
3. Verify:
   ```powershell
   node --version
   npm --version
   ```

---

### Issue: Module Not Found

**Solution:**
```powershell
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\frontend"
Remove-Item -Recurse -Force node_modules
Remove-Item package-lock.json
npm install
npm run dev
```

---

## 📋 Complete Commands (Copy & Paste)

### Start Frontend:

```powershell
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\frontend"
npm install
npm run dev
```

### Start Backend:

```powershell
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\src\backend"
pip install -r requirements_backend.txt
python start_server.py
```

---

## ✅ Setup Checklist

### Before Starting:
- [ ] Node.js 18+ installed
- [ ] Python 3.12+ installed
- [ ] npm installed
- [ ] pip installed

### Setup:
- [ ] Frontend dependencies installed (`npm install`)
- [ ] Backend dependencies installed (`pip install -r requirements_backend.txt`)
- [ ] Frontend is running (`npm run dev`)
- [ ] Backend is running (`python start_server.py`)

### Verification:
- [ ] `http://localhost:3001/` opens
- [ ] `http://localhost:8001/docs` opens
- [ ] Right green sidebar is displayed
- [ ] Multi-level menu works

---

## 📝 Important Notes

1. **Frontend Port:** Set to **3001** in `vite.config.ts`
2. **Backend Port:** Set to **8001**
3. **Paths:** Always use quotes (`"..."`) for paths with spaces
4. **Dependencies:** After each `git pull`, you may need to run `npm install`

---

**Good Luck! 🚀**

---

*This guide is automatically updated. Always check this file for the latest version.*

