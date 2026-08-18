# Quick Start - Offline Dashboard

Write-Host "🚀 i-Drill Offline Dashboard" -ForegroundColor Cyan
Write-Host ""

# Create .env if missing
if (-not (Test-Path ".env")) {
    Write-Host "📝 Creating .env file..." -ForegroundColor Yellow
    @"
POSTGRES_DB=drilling_db
POSTGRES_USER=drill_user
POSTGRES_PASSWORD=drill_password
SECRET_KEY=dev-secret-key-1234567890123456789012
DEFAULT_ADMIN_PASSWORD=admin123456
"@ | Out-File -FilePath ".env"
}

Write-Host "✅ Starting services..." -ForegroundColor Green
docker compose -f docker-compose.offline.yml up -d

Write-Host ""
Write-Host "Waiting for services to be ready..." -ForegroundColor Yellow
Start-Sleep -Seconds 8

Write-Host ""
Write-Host "✅ Dashboard is ready!" -ForegroundColor Green
Write-Host ""
Write-Host "📱 Open in browser:" -ForegroundColor Cyan
Write-Host "   http://localhost:3001" -ForegroundColor White
Write-Host ""
Write-Host "📚 API Documentation:" -ForegroundColor Cyan
Write-Host "   http://localhost:8001/docs" -ForegroundColor White
Write-Host ""
Write-Host "⏸️  To stop:" -ForegroundColor Yellow
Write-Host "   docker compose -f docker-compose.offline.yml down" -ForegroundColor Gray
Write-Host ""
