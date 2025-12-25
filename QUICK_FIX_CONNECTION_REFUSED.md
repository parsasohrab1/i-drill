# 🔧 Quick Fix: Connection Refused Error

## Problem
You're seeing `ERR_CONNECTION_REFUSED` when trying to access localhost. This means the services aren't running.

## Solution

### Option 1: Use the Startup Script (Recommended)

1. **Start Docker Desktop** (if not already running)
   - Look for Docker Desktop in your Start menu
   - Wait until it shows "Docker Desktop is running"

2. **Run the startup script**:
   ```powershell
   cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\i-drill"
   .\START_SERVICES.ps1
   ```

3. **Wait 10-20 seconds** for services to start

4. **Access the application**:
   - Frontend: http://localhost:3001
   - Backend API: http://localhost:8001/docs

### Option 2: Manual Startup

#### Step 1: Start Docker Desktop
- Open Docker Desktop from Start menu
- Wait until it's fully started

#### Step 2: Verify .env file exists
```powershell
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\i-drill"
Test-Path .env
```

If it returns `False`, create it:
```powershell
Copy-Item docker-compose.env.example .env
# Then edit .env and set secure passwords
```

#### Step 3: Start Docker services
```powershell
docker-compose up -d
```

Wait 15-20 seconds for services to be ready.

#### Step 4: Start Backend
```powershell
cd src\backend
python start_server.py
```

Keep this window open!

#### Step 5: Start Frontend (in a new terminal)
```powershell
cd frontend
npm install  # Only needed first time
npm run dev
```

Keep this window open!

### Option 3: Check What's Running

If you're not sure what's running:

```powershell
# Check ports
netstat -ano | findstr ":3001 :8001 :5432 :9092"

# Check Docker containers
docker ps

# Check processes
Get-Process | Where-Object {$_.ProcessName -like "*node*" -or $_.ProcessName -like "*python*"}
```

## Common Issues

### Issue 1: Docker Desktop Not Running
**Error**: `error during connect: open //./pipe/dockerDesktopLinuxEngine`

**Solution**: 
- Start Docker Desktop
- Wait until it shows "Docker Desktop is running"
- Try again

### Issue 2: Missing Environment Variables
**Error**: `POSTGRES_PASSWORD variable is not set` or `DB_PASSWORD environment variable must be set`

**Solution**:
1. Make sure `.env` file exists in the `i-drill` directory
2. Copy from example: `Copy-Item docker-compose.env.example .env`
3. Edit `.env` and set:
   - `POSTGRES_PASSWORD=YourStrongPassword123!@#` (min 16 chars)
   - `SECRET_KEY=YourSecretKeyMin32CharactersLong123456` (min 32 chars)
   - `DEFAULT_ADMIN_PASSWORD=AdminPass123!@#` (min 12 chars)
   - `DB_PASSWORD=YourStrongPassword123!@#` (same as POSTGRES_PASSWORD)

### Issue 3: Port Already in Use
**Error**: Port 3001 or 8001 already in use

**Solution**:
```powershell
# Find what's using the port
netstat -ano | findstr ":3001"
netstat -ano | findstr ":8001"

# Kill the process (replace PID with actual process ID)
taskkill /PID <PID> /F
```

### Issue 4: Backend Can't Connect to Database
**Error**: `Connection refused` or `Failed to initialize database pool`

**Solution**:
1. Make sure Docker services are running: `docker-compose ps`
2. Check PostgreSQL is healthy: `docker-compose logs postgres`
3. Restart services: `docker-compose restart`

## Verification

After starting services, verify they're working:

1. **Backend Health Check**:
   ```powershell
   curl http://localhost:8001/health
   ```
   Should return: `{"status":"healthy",...}`

2. **Backend API Docs**:
   Open: http://localhost:8001/docs

3. **Frontend**:
   Open: http://localhost:3001

## Still Having Issues?

1. Check Docker Desktop is running
2. Check `.env` file exists and has all required variables
3. Check no firewall is blocking ports 3001, 8001, 5432, 9092
4. Check Windows Defender or antivirus isn't blocking Docker

## Need Help?

- Check logs: `docker-compose logs`
- Backend logs: Check the PowerShell window running `start_server.py`
- Frontend logs: Check the PowerShell window running `npm run dev`

