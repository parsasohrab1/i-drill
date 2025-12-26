# ============================================================
# 🚀 i-Drill Dashboard Live Startup Script
# ============================================================
# این اسکریپت داشبورد را با کیفیت بالا و به صورت زنده اجرا می‌کند
# بدون نیاز به اینترنت - از Mock Data استفاده می‌کند
# ============================================================

# تنظیمات رنگ و نمایش
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

# تابع نمایش هدر
function Show-Header {
    Write-Host ""
    Write-Host "╔════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
    Write-Host "║                                                            ║" -ForegroundColor Cyan
    Write-Host "║     🚀 i-Drill Dashboard - Live Startup Script            ║" -ForegroundColor Cyan
    Write-Host "║                                                            ║" -ForegroundColor Cyan
    Write-Host "║     Version: 2.0.0 | Quality: High | Mode: Live          ║" -ForegroundColor Cyan
    Write-Host "║                                                            ║" -ForegroundColor Cyan
    Write-Host "╚════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
    Write-Host ""
}

# تابع نمایش پیام موفقیت
function Show-Success {
    param([string]$Message)
    Write-Host "✅ $Message" -ForegroundColor Green
}

# تابع نمایش پیام خطا
function Show-Error {
    param([string]$Message)
    Write-Host "❌ $Message" -ForegroundColor Red
}

# تابع نمایش پیام اطلاعات
function Show-Info {
    param([string]$Message)
    Write-Host "ℹ️  $Message" -ForegroundColor Yellow
}

# تابع نمایش پیام پیشرفت
function Show-Progress {
    param([string]$Message)
    Write-Host "🔄 $Message" -ForegroundColor Cyan
}

# تابع بررسی وجود دستور
function Test-Command {
    param([string]$Command)
    try {
        $null = Get-Command $Command -ErrorAction Stop
        return $true
    } catch {
        return $false
    }
}

# تابع بررسی پورت
function Test-Port {
    param([int]$Port)
    $connection = Test-NetConnection -ComputerName localhost -Port $Port -WarningAction SilentlyContinue -InformationLevel Quiet
    return $connection
}

# شروع اسکریپت
Show-Header

# ============================================================
# مرحله 1: بررسی مسیرها
# ============================================================
Write-Host "📁 Step 1: Checking Project Paths..." -ForegroundColor Magenta
Write-Host "─────────────────────────────────────────────────────────────" -ForegroundColor Gray

$projectRoot = $PSScriptRoot
$backendPath = Join-Path $projectRoot "src\backend"
$frontendPath = Join-Path $projectRoot "frontend"

if (-not (Test-Path $projectRoot)) {
    Show-Error "Project root not found: $projectRoot"
    exit 1
}
Show-Success "Project root: $projectRoot"

if (-not (Test-Path $backendPath)) {
    Show-Error "Backend path not found: $backendPath"
    exit 1
}
Show-Success "Backend path: $backendPath"

if (-not (Test-Path $frontendPath)) {
    Show-Error "Frontend path not found: $frontendPath"
    exit 1
}
Show-Success "Frontend path: $frontendPath"

Write-Host ""

# ============================================================
# مرحله 2: بررسی نیازمندی‌ها
# ============================================================
Write-Host "🔍 Step 2: Checking Requirements..." -ForegroundColor Magenta
Write-Host "─────────────────────────────────────────────────────────────" -ForegroundColor Gray

# بررسی Node.js
if (Test-Command "node") {
    $nodeVersion = (node --version)
    Show-Success "Node.js installed: $nodeVersion"
} else {
    Show-Error "Node.js is not installed. Please install Node.js 18+ from https://nodejs.org"
    exit 1
}

# بررسی npm
if (Test-Command "npm") {
    $npmVersion = (npm --version)
    Show-Success "npm installed: $npmVersion"
} else {
    Show-Error "npm is not installed"
    exit 1
}

# بررسی Python
if (Test-Command "python") {
    $pythonVersion = (python --version)
    Show-Success "Python installed: $pythonVersion"
} else {
    Show-Error "Python is not installed. Please install Python 3.12+ from https://www.python.org"
    exit 1
}

# بررسی pip
if (Test-Command "pip") {
    $pipVersion = (pip --version)
    Show-Success "pip installed: $pipVersion"
} else {
    Show-Error "pip is not installed"
    exit 1
}

Write-Host ""

# ============================================================
# مرحله 3: بررسی Dependencies
# ============================================================
Write-Host "📦 Step 3: Checking Dependencies..." -ForegroundColor Magenta
Write-Host "─────────────────────────────────────────────────────────────" -ForegroundColor Gray

# بررسی Frontend Dependencies
$frontendNodeModules = Join-Path $frontendPath "node_modules"
if (-not (Test-Path $frontendNodeModules)) {
    Show-Info "Frontend dependencies not found. Installing..."
    Set-Location $frontendPath
    npm install
    if ($LASTEXITCODE -ne 0) {
        Show-Error "Failed to install frontend dependencies"
        exit 1
    }
    Show-Success "Frontend dependencies installed"
} else {
    Show-Success "Frontend dependencies found"
}

# بررسی Backend Dependencies (ساده - فقط بررسی requirements file)
$backendRequirements = Join-Path $backendPath "requirements_backend.txt"
if (Test-Path $backendRequirements) {
    Show-Success "Backend requirements file found"
    Show-Info "Note: Backend dependencies will be checked on startup"
} else {
    Show-Info "Backend requirements file not found (optional)"
}

Write-Host ""

# ============================================================
# مرحله 4: بررسی پورت‌ها
# ============================================================
Write-Host "🔌 Step 4: Checking Ports..." -ForegroundColor Magenta
Write-Host "─────────────────────────────────────────────────────────────" -ForegroundColor Gray

$frontendPort = 3001
$backendPort = 8001

# بررسی پورت Frontend
if (Test-Port -Port $frontendPort) {
    Show-Info "Port $frontendPort is in use. Attempting to free it..."
    $process = Get-NetTCPConnection -LocalPort $frontendPort -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -First 1
    if ($process) {
        try {
            Stop-Process -Id $process -Force -ErrorAction SilentlyContinue
            Start-Sleep -Seconds 2
            Show-Success "Port $frontendPort freed"
        } catch {
            Show-Error "Could not free port $frontendPort. Please close the application using it manually."
            exit 1
        }
    }
} else {
    Show-Success "Port $frontendPort is available"
}

# بررسی پورت Backend
if (Test-Port -Port $backendPort) {
    Show-Info "Port $backendPort is in use. Attempting to free it..."
    $process = Get-NetTCPConnection -LocalPort $backendPort -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -First 1
    if ($process) {
        try {
            Stop-Process -Id $process -Force -ErrorAction SilentlyContinue
            Start-Sleep -Seconds 2
            Show-Success "Port $backendPort freed"
        } catch {
            Show-Error "Could not free port $backendPort. Please close the application using it manually."
            exit 1
        }
    }
} else {
    Show-Success "Port $backendPort is available"
}

Write-Host ""

# ============================================================
# مرحله 5: راه‌اندازی Backend
# ============================================================
Write-Host "🔧 Step 5: Starting Backend Server..." -ForegroundColor Magenta
Write-Host "─────────────────────────────────────────────────────────────" -ForegroundColor Gray

Show-Progress "Starting Backend on port $backendPort..."

$backendCommand = "cd '$backendPath'; `$Host.UI.RawUI.WindowTitle = 'i-Drill Backend Server (Port $backendPort)'; Write-Host ''; Write-Host '╔════════════════════════════════════════════════════════════╗' -ForegroundColor Green; Write-Host '║                                                            ║' -ForegroundColor Green; Write-Host '║     🔧 i-Drill Backend Server                              ║' -ForegroundColor Green; Write-Host '║                                                            ║' -ForegroundColor Green; Write-Host '║     Port: $backendPort                                         ║' -ForegroundColor Green; Write-Host '║     API Docs: http://localhost:$backendPort/docs              ║' -ForegroundColor Green; Write-Host '║     Health: http://localhost:$backendPort/health              ║' -ForegroundColor Green; Write-Host '║                                                            ║' -ForegroundColor Green; Write-Host '╚════════════════════════════════════════════════════════════╝' -ForegroundColor Green; Write-Host ''; python start_server.py; Write-Host ''; Write-Host 'Backend server stopped. Press any key to close...' -ForegroundColor Yellow; `$null = `$Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown')"

$backendProcess = Start-Process powershell.exe -ArgumentList "-NoExit", "-Command", $backendCommand -WindowStyle Normal -PassThru
Start-Sleep -Seconds 5

Show-Success "Backend server starting in new window"
Show-Info "Waiting for backend to initialize..."

# صبر برای راه‌اندازی Backend
$backendReady = $false
$maxAttempts = 30
$attempt = 0

while (-not $backendReady -and $attempt -lt $maxAttempts) {
    Start-Sleep -Seconds 2
    $attempt++
    if (Test-Port -Port $backendPort) {
        $backendReady = $true
        Show-Success "Backend server is ready!"
    } else {
        Write-Host "." -NoNewline -ForegroundColor Gray
    }
}

if (-not $backendReady) {
    Show-Error "Backend server did not start in time. Please check the backend window for errors."
} else {
    Write-Host ""
}

Write-Host ""

# ============================================================
# مرحله 6: راه‌اندازی Frontend
# ============================================================
Write-Host "🎨 Step 6: Starting Frontend Dashboard..." -ForegroundColor Magenta
Write-Host "─────────────────────────────────────────────────────────────" -ForegroundColor Gray

Show-Progress "Starting Frontend on port $frontendPort..."

$frontendCommand = "cd '$frontendPath'; `$Host.UI.RawUI.WindowTitle = 'i-Drill Frontend Dashboard (Port $frontendPort)'; Write-Host ''; Write-Host '╔════════════════════════════════════════════════════════════╗' -ForegroundColor Cyan; Write-Host '║                                                            ║' -ForegroundColor Cyan; Write-Host '║     🎨 i-Drill Frontend Dashboard                          ║' -ForegroundColor Cyan; Write-Host '║                                                            ║' -ForegroundColor Cyan; Write-Host '║     Port: $frontendPort                                         ║' -ForegroundColor Cyan; Write-Host '║     URL: http://localhost:$frontendPort/                      ║' -ForegroundColor Cyan; Write-Host '║     Mode: Live (Mock Data)                                  ║' -ForegroundColor Cyan; Write-Host '║                                                            ║' -ForegroundColor Cyan; Write-Host '╚════════════════════════════════════════════════════════════╝' -ForegroundColor Cyan; Write-Host ''; npm run dev; Write-Host ''; Write-Host 'Frontend server stopped. Press any key to close...' -ForegroundColor Yellow; `$null = `$Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown')"

$frontendProcess = Start-Process powershell.exe -ArgumentList "-NoExit", "-Command", $frontendCommand -WindowStyle Normal -PassThru
Start-Sleep -Seconds 5

Show-Success "Frontend dashboard starting in new window"
Show-Info "Waiting for frontend to initialize..."

# صبر برای راه‌اندازی Frontend
$frontendReady = $false
$maxAttempts = 30
$attempt = 0

while (-not $frontendReady -and $attempt -lt $maxAttempts) {
    Start-Sleep -Seconds 2
    $attempt++
    if (Test-Port -Port $frontendPort) {
        $frontendReady = $true
        Show-Success "Frontend dashboard is ready!"
    } else {
        Write-Host "." -NoNewline -ForegroundColor Gray
    }
}

if (-not $frontendReady) {
    Show-Error "Frontend dashboard did not start in time. Please check the frontend window for errors."
} else {
    Write-Host ""
}

Write-Host ""

# ============================================================
# مرحله 7: نمایش اطلاعات نهایی
# ============================================================
Write-Host "╔════════════════════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║                                                            ║" -ForegroundColor Green
Write-Host "║     ✅ Dashboard Successfully Started!                     ║" -ForegroundColor Green
Write-Host "║                                                            ║" -ForegroundColor Green
Write-Host "╚════════════════════════════════════════════════════════════╝" -ForegroundColor Green
Write-Host ""

Write-Host "🌐 Access URLs:" -ForegroundColor Magenta
Write-Host "─────────────────────────────────────────────────────────────" -ForegroundColor Gray
Write-Host ""
Write-Host "   📊 Main Dashboard:" -ForegroundColor White
Write-Host "      http://localhost:$frontendPort/" -ForegroundColor Cyan
Write-Host ""
Write-Host "   🎯 Key Pages:" -ForegroundColor White
Write-Host "      • Gauge Page:    http://localhost:$frontendPort/display/gauge" -ForegroundColor Cyan
Write-Host "      • Sensor Page:   http://localhost:$frontendPort/display/sensor" -ForegroundColor Cyan
Write-Host "      • Control Page:  http://localhost:$frontendPort/display/control" -ForegroundColor Cyan
Write-Host "      • RPM Page:      http://localhost:$frontendPort/display/rpm" -ForegroundColor Cyan
Write-Host "      • Real-Time:     http://localhost:$frontendPort/realtime" -ForegroundColor Cyan
Write-Host ""
Write-Host "   🔧 Backend API:" -ForegroundColor White
Write-Host "      • API Server:    http://localhost:$backendPort" -ForegroundColor Cyan
Write-Host "      • API Docs:      http://localhost:$backendPort/docs" -ForegroundColor Cyan
Write-Host "      • Health Check:  http://localhost:$backendPort/health" -ForegroundColor Cyan
Write-Host ""

Write-Host "📝 Important Notes:" -ForegroundColor Magenta
Write-Host "─────────────────────────────────────────────────────────────" -ForegroundColor Gray
Write-Host "   • Dashboard runs in LIVE mode with Mock Data" -ForegroundColor Yellow
Write-Host "   • No internet connection required" -ForegroundColor Yellow
Write-Host "   • Keep both PowerShell windows open" -ForegroundColor Yellow
Write-Host "   • Press Ctrl+C in each window to stop services" -ForegroundColor Yellow
Write-Host ""

Write-Host "🎨 Dashboard Features:" -ForegroundColor Magenta
Write-Host "─────────────────────────────────────────────────────────────" -ForegroundColor Gray
Write-Host "   ✅ TURBIN-style design with green right sidebar" -ForegroundColor Green
Write-Host "   ✅ Multi-level nested menu" -ForegroundColor Green
Write-Host "   ✅ Real-time gauge updates (every 1 second)" -ForegroundColor Green
Write-Host "   ✅ Interactive charts and visualizations" -ForegroundColor Green
Write-Host "   ✅ Control panel with threshold management" -ForegroundColor Green
Write-Host ""

Write-Host "🚀 Opening dashboard in browser..." -ForegroundColor Cyan
Start-Sleep -Seconds 3

# باز کردن مرورگر
try {
    Start-Process "http://localhost:$frontendPort/"
    Show-Success "Browser opened"
} catch {
    Show-Info "Please manually open: http://localhost:$frontendPort/"
}

Write-Host ""
Write-Host "═══════════════════════════════════════════════════════════════" -ForegroundColor Gray
Write-Host "   Dashboard is running! Enjoy! 🎉" -ForegroundColor Green
Write-Host "═══════════════════════════════════════════════════════════════" -ForegroundColor Gray
Write-Host ""

# نگه داشتن اسکریپت باز
Write-Host "Press any key to exit this window (services will continue running)..." -ForegroundColor Yellow
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

