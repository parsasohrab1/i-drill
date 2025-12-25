# 🚀 Script to Start i-Drill Services
# This script helps you start all required services

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Starting i-Drill Services" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if .env file exists
$envPath = Join-Path $PSScriptRoot ".env"
if (-not (Test-Path $envPath)) {
    Write-Host "❌ ERROR: .env file not found!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Creating .env file from template..." -ForegroundColor Yellow
    $examplePath = Join-Path $PSScriptRoot "docker-compose.env.example"
    if (Test-Path $examplePath) {
        Copy-Item $examplePath $envPath
        Write-Host "✅ Created .env file from template" -ForegroundColor Green
        Write-Host ""
        Write-Host "⚠️  IMPORTANT: Please edit .env file and set secure passwords:" -ForegroundColor Yellow
        Write-Host "     - POSTGRES_PASSWORD (minimum 16 characters)" -ForegroundColor Yellow
        Write-Host "     - DB_PASSWORD (should match POSTGRES_PASSWORD)" -ForegroundColor Yellow
        Write-Host "     - SECRET_KEY (minimum 32 characters)" -ForegroundColor Yellow
        Write-Host "     - DEFAULT_ADMIN_PASSWORD (minimum 12 characters)" -ForegroundColor Yellow
        Write-Host ""
        Write-Host "Press any key to continue after editing .env..." -ForegroundColor Cyan
        $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
    } else {
        Write-Host "❌ Template file not found: $examplePath" -ForegroundColor Red
        exit 1
    }
}

# Check if DB_PASSWORD is set (backend needs this)
$envContent = Get-Content $envPath -Raw
if ($envContent -notmatch "DB_PASSWORD\s*=") {
    Write-Host "⚠️  DB_PASSWORD not found in .env. Adding it..." -ForegroundColor Yellow
    # Try to get POSTGRES_PASSWORD value
    if ($envContent -match "POSTGRES_PASSWORD\s*=\s*(.+)") {
        $postgresPassword = $matches[1].Trim()
        Add-Content $envPath "`n# Backend database password (should match POSTGRES_PASSWORD)`nDB_PASSWORD=$postgresPassword"
        Write-Host "✅ Added DB_PASSWORD to .env" -ForegroundColor Green
    } else {
        Write-Host "⚠️  Could not auto-add DB_PASSWORD. Please add it manually to .env:" -ForegroundColor Yellow
        Write-Host "     DB_PASSWORD=YourStrongPassword123!@#" -ForegroundColor Yellow
    }
}

Write-Host "✅ .env file found" -ForegroundColor Green
Write-Host ""

# Check Docker
Write-Host "Checking Docker..." -ForegroundColor Yellow
try {
    $dockerVersion = docker --version 2>&1
    Write-Host "✅ Docker installed: $dockerVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Docker not found. Please install Docker Desktop." -ForegroundColor Red
    exit 1
}

# Check if Docker Desktop is running
try {
    docker ps 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) {
        throw "Docker daemon not running"
    }
    Write-Host "✅ Docker Desktop is running" -ForegroundColor Green
} catch {
    Write-Host "❌ Docker Desktop is not running!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please start Docker Desktop and try again." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Attempting to start Docker Desktop..." -ForegroundColor Yellow
    Start-Process "C:\Program Files\Docker\Docker\Docker Desktop.exe" -ErrorAction SilentlyContinue
    Write-Host "Waiting for Docker Desktop to start (30 seconds)..." -ForegroundColor Yellow
    Start-Sleep -Seconds 30
    
    # Check again
    try {
        docker ps 2>&1 | Out-Null
        if ($LASTEXITCODE -ne 0) {
            throw "Docker daemon still not running"
        }
        Write-Host "✅ Docker Desktop is now running" -ForegroundColor Green
    } catch {
        Write-Host "❌ Docker Desktop failed to start. Please start it manually." -ForegroundColor Red
        exit 1
    }
}

Write-Host ""

# Start Docker services
Write-Host "🚀 Starting Docker services (PostgreSQL, Kafka, Redis, MLflow)..." -ForegroundColor Yellow
cd $PSScriptRoot
docker-compose up -d

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Failed to start Docker services" -ForegroundColor Red
    Write-Host "Check the error messages above." -ForegroundColor Yellow
    exit 1
}

Write-Host ""
Write-Host "⏳ Waiting for services to be ready (15 seconds)..." -ForegroundColor Yellow
Start-Sleep -Seconds 15

# Check service status
Write-Host ""
Write-Host "Checking service status..." -ForegroundColor Yellow
docker-compose ps

Write-Host ""
Write-Host "✅ Docker services started!" -ForegroundColor Green
Write-Host ""

# Start Backend
Write-Host "🚀 Starting Backend Server (Port 8001)..." -ForegroundColor Yellow
$backendPath = Join-Path $PSScriptRoot "src\backend"
if (Test-Path $backendPath) {
    $backendCommand = "Write-Host '=== Backend Server (Port 8001) ===' -ForegroundColor Cyan; cd '$backendPath'; python start_server.py; pause"
    Start-Process powershell.exe -ArgumentList "-NoExit", "-Command", $backendCommand -WindowStyle Normal
    Write-Host "✅ Backend server starting in new window" -ForegroundColor Green
} else {
    Write-Host "⚠️  Backend path not found: $backendPath" -ForegroundColor Yellow
}

Start-Sleep -Seconds 3

# Start Frontend
Write-Host "🚀 Starting Frontend Server (Port 3001)..." -ForegroundColor Yellow
$frontendPath = Join-Path $PSScriptRoot "frontend"
if (Test-Path $frontendPath) {
    # Check if node_modules exists
    $nodeModulesPath = Join-Path $frontendPath "node_modules"
    if (-not (Test-Path $nodeModulesPath)) {
        Write-Host "⚠️  node_modules not found. Installing dependencies..." -ForegroundColor Yellow
        $frontendCommand = "Write-Host '=== Installing Frontend Dependencies ===' -ForegroundColor Cyan; cd '$frontendPath'; npm install; Write-Host '=== Frontend Server (Port 3001) ===' -ForegroundColor Cyan; npm run dev; pause"
    } else {
        $frontendCommand = "Write-Host '=== Frontend Server (Port 3001) ===' -ForegroundColor Cyan; cd '$frontendPath'; npm run dev; pause"
    }
    Start-Process powershell.exe -ArgumentList "-NoExit", "-Command", $frontendCommand -WindowStyle Normal
    Write-Host "✅ Frontend server starting in new window" -ForegroundColor Green
} else {
    Write-Host "⚠️  Frontend path not found: $frontendPath" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Services Starting..." -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Frontend Dashboard: http://localhost:3001" -ForegroundColor Cyan
Write-Host "Backend API Docs: http://localhost:8001/docs" -ForegroundColor Cyan
Write-Host "Backend Health: http://localhost:8001/health" -ForegroundColor Cyan
Write-Host ""
Write-Host "Please wait 10-20 seconds for all services to be ready." -ForegroundColor Yellow
Write-Host ""
Write-Host "WARNING: Keep the PowerShell windows open to keep services running!" -ForegroundColor Yellow
Write-Host ""

