# Quick Backend Startup Script
# This script starts the backend server

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "   Starting i-Drill Backend" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

# Navigate to backend directory
$backendPath = Join-Path $projectRoot "src\backend"

if (-not (Test-Path $backendPath)) {
    Write-Host "❌ Backend directory not found: $backendPath" -ForegroundColor Red
    exit 1
}

# Check if .env exists
$envPath = Join-Path $backendPath ".env"
if (-not (Test-Path $envPath)) {
    Write-Host "⚠️  .env file not found at $envPath" -ForegroundColor Yellow
    Write-Host "   Backend may not work correctly without it." -ForegroundColor Yellow
}

# Check Python
Write-Host "Checking Python..." -ForegroundColor Yellow
try {
    $pythonVersion = python --version 2>&1
    Write-Host "✅ $pythonVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Python not found!" -ForegroundColor Red
    exit 1
}

# Start backend
Write-Host "`n🚀 Starting Backend Server..." -ForegroundColor Cyan
Write-Host "   Port: 8001" -ForegroundColor Gray
Write-Host "   API Docs: http://localhost:8001/docs" -ForegroundColor Gray
Write-Host ""

cd $backendPath

# Run backend
python start_server.py

Write-Host "`nBackend stopped." -ForegroundColor Yellow
pause

