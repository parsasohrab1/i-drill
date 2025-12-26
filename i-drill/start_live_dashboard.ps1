# i-Drill Live Dashboard Startup Script
# This script starts both backend and frontend services

$ErrorActionPreference = "Continue"
# Get script location
$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path

# Determine project root
# If script is in i-drill subfolder, project root is one level up
if ((Split-Path -Leaf $scriptPath) -eq "i-drill") {
    $projectRoot = Split-Path -Parent $scriptPath
} else {
    $projectRoot = $scriptPath
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "   i-Drill Live Dashboard Startup" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan
Write-Host "Project Root: $projectRoot" -ForegroundColor Gray

# Check Python installation
Write-Host "`nChecking Python..." -ForegroundColor Yellow
try {
    $pythonVersion = python --version 2>&1
    Write-Host "✅ $pythonVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Python not found. Please install Python 3.10+" -ForegroundColor Red
    exit 1
}

# Check Node.js installation
Write-Host "`nChecking Node.js..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version 2>&1
    Write-Host "✅ $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js not found. Please install Node.js 18+" -ForegroundColor Red
    exit 1
}

# Check if .env file exists
$backendPath = Join-Path $projectRoot "src\backend"
$envPath = Join-Path $backendPath ".env"
if (Test-Path $envPath) {
    Write-Host "`n✅ Backend .env file found" -ForegroundColor Green
} else {
    Write-Host "`n⚠️  Backend .env file not found at $envPath" -ForegroundColor Yellow
    Write-Host "   Creating from config.env.example..." -ForegroundColor Yellow
    $examplePath = Join-Path $backendPath "config.env.example"
    if (Test-Path $examplePath) {
        Copy-Item $examplePath $envPath
        Write-Host "   ⚠️  Please edit .env file and set required values!" -ForegroundColor Yellow
        Write-Host "   Press any key to continue anyway..." -ForegroundColor Yellow
        $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
    } else {
        Write-Host "   ❌ config.env.example not found!" -ForegroundColor Red
        exit 1
    }
}

# Check if PostgreSQL is running (optional check)
Write-Host "`nChecking PostgreSQL (optional)..." -ForegroundColor Yellow
try {
    $pgCheck = Get-Process -Name "postgres" -ErrorAction SilentlyContinue
    if ($pgCheck) {
        Write-Host "✅ PostgreSQL process found" -ForegroundColor Green
    } else {
        Write-Host "⚠️  PostgreSQL process not found" -ForegroundColor Yellow
        Write-Host "   Backend will try to connect, but may fail if database is not running" -ForegroundColor Yellow
    }
} catch {
    Write-Host "⚠️  Could not check PostgreSQL status" -ForegroundColor Yellow
}

# Check if ports are available
Write-Host "`nChecking ports..." -ForegroundColor Yellow
$backendPort = 8001
$frontendPort = 5173

$backendInUse = Get-NetTCPConnection -LocalPort $backendPort -ErrorAction SilentlyContinue
$frontendInUse = Get-NetTCPConnection -LocalPort $frontendPort -ErrorAction SilentlyUse

if ($backendInUse) {
    Write-Host "⚠️  Port $backendPort is already in use" -ForegroundColor Yellow
    Write-Host "   You may need to stop the existing backend server" -ForegroundColor Yellow
} else {
    Write-Host "✅ Port $backendPort is available" -ForegroundColor Green
}

if ($frontendInUse) {
    Write-Host "⚠️  Port $frontendPort is already in use" -ForegroundColor Yellow
    Write-Host "   Vite will automatically use the next available port" -ForegroundColor Yellow
} else {
    Write-Host "✅ Port $frontendPort is available" -ForegroundColor Green
}

# Start Backend
Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "Starting Backend Server (Port $backendPort)..." -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

$backendCommand = @"
Write-Host '=== i-Drill Backend Server ===' -ForegroundColor Cyan
Write-Host 'Port: $backendPort' -ForegroundColor Gray
Write-Host 'API Docs: http://localhost:$backendPort/docs' -ForegroundColor Gray
Write-Host ''
cd '$backendPath'
`$env:APP_ENV = 'development'
python start_server.py
Write-Host "`nBackend server stopped. Press any key to close..." -ForegroundColor Yellow
`$null = `$Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown')
"@

Start-Process powershell.exe -ArgumentList "-NoExit", "-Command", $backendCommand -WindowStyle Normal

# Wait a bit for backend to start
Write-Host "Waiting for backend to initialize..." -ForegroundColor Yellow
Start-Sleep -Seconds 5

# Start Frontend
Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "Starting Frontend Dashboard..." -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

# Check frontend location (could be in project root or i-drill folder)
$frontendPath = Join-Path $projectRoot "frontend"
if (-not (Test-Path $frontendPath)) {
    $frontendPath = Join-Path (Join-Path $projectRoot "i-drill") "frontend"
}
if (-not (Test-Path $frontendPath)) {
    Write-Host "❌ Frontend folder not found!" -ForegroundColor Red
    exit 1
}
Write-Host "Frontend path: $frontendPath" -ForegroundColor Gray

# Check if node_modules exists
$nodeModulesPath = Join-Path $frontendPath "node_modules"
if (-not (Test-Path $nodeModulesPath)) {
    Write-Host "⚠️  node_modules not found. Installing dependencies..." -ForegroundColor Yellow
    Set-Location $frontendPath
    npm install
    Set-Location $projectRoot
}

$frontendCommand = @"
Write-Host '=== i-Drill Frontend Dashboard ===' -ForegroundColor Cyan
Write-Host 'Starting Vite dev server...' -ForegroundColor Gray
Write-Host ''
cd '$frontendPath'
npm run dev
Write-Host "`nFrontend server stopped. Press any key to close..." -ForegroundColor Yellow
`$null = `$Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown')
"@

Start-Process powershell.exe -ArgumentList "-NoExit", "-Command", $frontendCommand -WindowStyle Normal

# Wait a bit
Start-Sleep -Seconds 3

# Show status
Write-Host "`n========================================" -ForegroundColor Green
Write-Host "✅ Dashboard Starting!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Backend API:  http://localhost:$backendPort" -ForegroundColor Cyan
Write-Host "API Docs:     http://localhost:$backendPort/docs" -ForegroundColor Cyan
Write-Host "Frontend:     http://localhost:$frontendPort (or check terminal)" -ForegroundColor Cyan
Write-Host ""
Write-Host "Both services are running in separate windows." -ForegroundColor Gray
Write-Host "Close those windows to stop the services." -ForegroundColor Gray
Write-Host ""
Write-Host "Press any key to exit this script (services will continue running)..." -ForegroundColor Yellow
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

