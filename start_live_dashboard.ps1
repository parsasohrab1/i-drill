# Simple script to start i-Drill Live Dashboard
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Starting i-Drill Live Dashboard" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$projectRoot = $PSScriptRoot
$backendPath = Join-Path $projectRoot "src\backend"
$frontendPath = Join-Path $projectRoot "frontend"

# Check paths
if (-not (Test-Path $backendPath)) {
    Write-Host "ERROR: Backend path not found: $backendPath" -ForegroundColor Red
    exit 1
}

if (-not (Test-Path $frontendPath)) {
    Write-Host "ERROR: Frontend path not found: $frontendPath" -ForegroundColor Red
    exit 1
}

Write-Host "Starting Backend Server..." -ForegroundColor Yellow
$backendCommand = "cd '$backendPath'; Write-Host '=== Backend Server (Port 8001) ===' -ForegroundColor Cyan; python start_server.py"
Start-Process powershell.exe -ArgumentList "-NoExit", "-Command", $backendCommand -WindowStyle Normal

Start-Sleep -Seconds 3

Write-Host "Starting Frontend Dashboard..." -ForegroundColor Yellow
$frontendCommand = "cd '$frontendPath'; Write-Host '=== Frontend Dashboard (Port 5173) ===' -ForegroundColor Cyan; npm run dev"
Start-Process powershell.exe -ArgumentList "-NoExit", "-Command", $frontendCommand -WindowStyle Normal

Write-Host ""
Write-Host "Services are starting!" -ForegroundColor Green
Write-Host ""
Write-Host "Dashboard: http://localhost:5173" -ForegroundColor Cyan
Write-Host "API Docs: http://localhost:8001/docs" -ForegroundColor Cyan
Write-Host ""
Write-Host "Keep the PowerShell windows open!" -ForegroundColor Yellow
Write-Host "Press Ctrl+C in each window to stop the services." -ForegroundColor Gray

