# راه‌اندازی PostgreSQL برای i-Drill
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   راه‌اندازی PostgreSQL" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$projectRoot = $PSScriptRoot
Write-Host "مسیر پروژه: $projectRoot" -ForegroundColor Yellow
Write-Host ""

# بررسی Docker
Write-Host "بررسی Docker..." -ForegroundColor Cyan
try {
    docker --version | Out-Null
    Write-Host "✅ Docker در دسترس است" -ForegroundColor Green
} catch {
    Write-Host "❌ Docker در دسترس نیست" -ForegroundColor Red
    Write-Host "لطفاً Docker Desktop را راه‌اندازی کنید" -ForegroundColor Yellow
    exit 1
}

# بررسی Docker Engine
Write-Host "بررسی Docker Engine..." -ForegroundColor Cyan
try {
    docker info | Out-Null
    Write-Host "✅ Docker Engine در حال اجراست" -ForegroundColor Green
} catch {
    Write-Host "⚠️  Docker Engine در حال اجرا نیست" -ForegroundColor Yellow
    Write-Host "در حال راه‌اندازی Docker Desktop..." -ForegroundColor Yellow
    Start-Process "C:\Program Files\Docker\Docker\Docker Desktop.exe" -ErrorAction SilentlyContinue
    Write-Host "لطفاً 30-60 ثانیه صبر کنید..." -ForegroundColor Yellow
    Start-Sleep -Seconds 30
    
    # بررسی مجدد
    try {
        docker info | Out-Null
        Write-Host "✅ Docker Engine راه‌اندازی شد" -ForegroundColor Green
    } catch {
        Write-Host "❌ Docker Engine راه‌اندازی نشد" -ForegroundColor Red
        Write-Host "لطفاً Docker Desktop را به صورت دستی راه‌اندازی کنید" -ForegroundColor Yellow
        exit 1
    }
}

Write-Host ""

# بررسی container موجود
Write-Host "بررسی container موجود..." -ForegroundColor Cyan
$existing = docker ps -a --filter "name=postgres-idrill" --format "{{.Names}}" 2>&1

if ($existing -and $existing -ne "") {
    Write-Host "Container موجود است: $existing" -ForegroundColor Yellow
    
    # بررسی وضعیت
    $status = docker ps --filter "name=postgres-idrill" --format "{{.Status}}" 2>&1
    if ($status -and $status -ne "") {
        Write-Host "✅ PostgreSQL در حال اجراست: $status" -ForegroundColor Green
    } else {
        Write-Host "راه‌اندازی container..." -ForegroundColor Yellow
        docker start postgres-idrill
        Start-Sleep -Seconds 5
        Write-Host "✅ PostgreSQL راه‌اندازی شد" -ForegroundColor Green
    }
} else {
    Write-Host "ایجاد container جدید..." -ForegroundColor Yellow
    docker run --name postgres-idrill `
        -e POSTGRES_PASSWORD=postgres `
        -e POSTGRES_DB=drilling_db `
        -p 5432:5432 `
        -d postgres:15
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Container ایجاد و راه‌اندازی شد" -ForegroundColor Green
        Start-Sleep -Seconds 5
    } else {
        Write-Host "❌ خطا در ایجاد container" -ForegroundColor Red
        exit 1
    }
}

Write-Host ""
Write-Host "بررسی وضعیت نهایی..." -ForegroundColor Cyan
$status = docker ps --filter "name=postgres-idrill" --format "{{.Names}} - {{.Status}}" 2>&1
if ($status) {
    Write-Host "✅ $status" -ForegroundColor Green
} else {
    Write-Host "⚠️  Container راه‌اندازی نشد" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "بررسی اتصال به پورت 5432..." -ForegroundColor Cyan
$port = Get-NetTCPConnection -LocalPort 5432 -State Listen -ErrorAction SilentlyContinue
if ($port) {
    Write-Host "✅ PostgreSQL در حال گوش دادن به پورت 5432" -ForegroundColor Green
} else {
    Write-Host "⏳ منتظر راه‌اندازی کامل..." -ForegroundColor Yellow
    Start-Sleep -Seconds 5
    $port = Get-NetTCPConnection -LocalPort 5432 -State Listen -ErrorAction SilentlyContinue
    if ($port) {
        Write-Host "✅ PostgreSQL آماده است" -ForegroundColor Green
    } else {
        Write-Host "⚠️  پورت 5432 در دسترس نیست" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   PostgreSQL راه‌اندازی شد!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "اطلاعات اتصال:" -ForegroundColor Yellow
Write-Host "  Host: localhost" -ForegroundColor Gray
Write-Host "  Port: 5432" -ForegroundColor Gray
Write-Host "  Database: drilling_db" -ForegroundColor Gray
Write-Host "  User: postgres" -ForegroundColor Gray
Write-Host "  Password: postgres" -ForegroundColor Gray
Write-Host ""
Write-Host "حالا می‌توانید Backend را راه‌اندازی کنید:" -ForegroundColor Cyan
Write-Host "  cd src\backend" -ForegroundColor Gray
Write-Host "  python start_server.py" -ForegroundColor Gray
Write-Host ""

