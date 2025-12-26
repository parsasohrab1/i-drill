# Script to fix .env file for development mode
$envPath = Join-Path $PSScriptRoot "i-drill\src\backend\.env"

if (Test-Path $envPath) {
    Write-Host "🔧 Updating .env file for development mode..." -ForegroundColor Yellow
    
    $content = Get-Content $envPath -Raw
    
    # Replace APP_ENV
    $content = $content -replace '(?m)^APP_ENV=production', 'APP_ENV=development'
    
    # Replace CORS_ORIGINS
    $content = $content -replace '(?m)^CORS_ORIGINS=.*', 'CORS_ORIGINS=http://localhost:3000,http://localhost:3001,http://localhost:5173'
    
    # Comment out RATE_LIMIT_STORAGE_URL
    $content = $content -replace '(?m)^RATE_LIMIT_STORAGE_URL=.*', '# RATE_LIMIT_STORAGE_URL=redis://:your_redis_password@remote-redis.example.com:6379/0'
    
    Set-Content -Path $envPath -Value $content -NoNewline
    
    Write-Host "✅ .env file updated successfully!" -ForegroundColor Green
    Write-Host "   - APP_ENV=development" -ForegroundColor Gray
    Write-Host "   - CORS_ORIGINS set to localhost" -ForegroundColor Gray
    Write-Host "   - RATE_LIMIT_STORAGE_URL commented out (will use memory://)" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Please restart your backend server now." -ForegroundColor Yellow
} else {
    Write-Host "❌ .env file not found at: $envPath" -ForegroundColor Red
    Write-Host "   Please check the path and try again." -ForegroundColor Yellow
}

