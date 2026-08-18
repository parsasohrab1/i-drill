# i-Drill Offline Dashboard Startup Script (Docker)
# This script runs the entire dashboard offline using Docker Compose

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   i-Drill Offline Dashboard (Docker)" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$projectRoot = $PSScriptRoot

# Check if .env exists, if not create it
$envFile = Join-Path $projectRoot ".env"
if (-not (Test-Path $envFile)) {
    Write-Host "Creating .env file with defaults..." -ForegroundColor Yellow
    @"
POSTGRES_DB=drilling_db
POSTGRES_USER=drill_user
POSTGRES_PASSWORD=drill_password_secure_change_me
SECRET_KEY=dev-secret-key-1234567890123456789012
DEFAULT_ADMIN_PASSWORD=admin123456
REDIS_PASSWORD=
"@ | Out-File -FilePath $envFile -Encoding UTF8
    Write-Host ".env file created. Update passwords in production!" -ForegroundColor Yellow
    Write-Host ""
}

Write-Host "Building and starting services..." -ForegroundColor Green
Write-Host ""

# Build and start
docker compose -f docker-compose.offline.yml up --build -d

Start-Sleep -Seconds 5

Write-Host ""
Write-Host "========== SERVICE STATUS ==========" -ForegroundColor Cyan
docker compose -f docker-compose.offline.yml ps
Write-Host ""

Write-Host "Dashboard URLs:" -ForegroundColor Green
Write-Host "  • Frontend:  http://localhost:3001" -ForegroundColor Cyan
Write-Host "  • API Docs:  http://localhost:8001/docs" -ForegroundColor Cyan
Write-Host "  • Database:  localhost:5432" -ForegroundColor Cyan
Write-Host "  • Redis:     localhost:6379" -ForegroundColor Cyan
Write-Host ""

Write-Host "View logs:" -ForegroundColor Yellow
Write-Host "  docker compose -f docker-compose.offline.yml logs -f" -ForegroundColor Gray
Write-Host ""

Write-Host "Stop services:" -ForegroundColor Yellow
Write-Host "  docker compose -f docker-compose.offline.yml down" -ForegroundColor Gray
Write-Host ""
