# OFFLINE DASHBOARD EXECUTION GUIDE
# اجرای داشبورد بدون اتصال به اینترنت

## ✅ WHAT YOU GET / آنچه دریافت می‌کنید

A complete **offline, live-reload dashboard** containerized with Docker:
- FastAPI backend (8001)
- React frontend (3001)  
- PostgreSQL database (5432)
- Redis cache (6379)
- All dependencies cached locally

---

## 🚀 QUICK START (30 SECONDS)

### Windows PowerShell:
```powershell
.\start_offline_quick.ps1
```

Then open: **http://localhost:3001**

### Linux/macOS:
```bash
chmod +x start_offline_quick.sh
./start_offline_quick.sh
```

---

## 📋 FILES CREATED

| File | Purpose |
|------|---------|
| `docker-compose.offline.yml` | Complete offline Docker setup |
| `frontend/Dockerfile` | React frontend containerization |
| `.dockerignore` | Build optimization |
| `start_offline_quick.ps1` | Windows quick-start |
| `start_offline_quick.sh` | Linux/macOS quick-start |
| `.env` | Environment variables (existing) |

---

## 🎯 HOW IT WORKS

### Build Once, Run Forever
```bash
docker compose -f docker-compose.offline.yml build  # One-time build
docker compose -f docker-compose.offline.yml up -d  # Start services
```

### Live Reload (Auto-Detect Code Changes)
- **Frontend changes** → Auto-reload in browser (Vite dev server)
- **Backend changes** → Auto-reload with uvicorn `--reload`
- **Database changes** → Applied instantly to PostgreSQL

### Network Architecture
```
Host (You)
  ├── Frontend (localhost:3001) ← React Vite dev server
  ├── Backend (localhost:8001) ← FastAPI uvicorn
  ├── Database (localhost:5432) ← PostgreSQL
  └── Cache (localhost:6379) ← Redis
```

All services run in isolated Docker network (i-drill-offline).

---

## 📱 ACCESS POINTS

| Service | URL | User:Pass |
|---------|-----|-----------|
| Dashboard | http://localhost:3001 | - |
| API Docs | http://localhost:8001/docs | - |
| Database | localhost:5432 | drill_user:drill_password |
| Cache | localhost:6379 | - |

---

## 🛑 STOP SERVICES

### All at once:
```bash
docker compose -f docker-compose.offline.yml down
```

### Keep volumes (database persists):
```bash
docker compose -f docker-compose.offline.yml down
```

### Remove everything (clean slate):
```bash
docker compose -f docker-compose.offline.yml down -v
```

---

## 📊 MONITORING

### Check service status:
```bash
docker compose -f docker-compose.offline.yml ps
```

### View live logs (all services):
```bash
docker compose -f docker-compose.offline.yml logs -f
```

### View specific logs:
```bash
docker compose -f docker-compose.offline.yml logs -f fastapi     # Backend only
docker compose -f docker-compose.offline.yml logs -f frontend    # Frontend only
docker compose -f docker-compose.offline.yml logs -f postgres    # Database only
docker compose -f docker-compose.offline.yml logs -f redis       # Cache only
```

### Check resource usage:
```bash
docker stats
```

---

## 🔧 TROUBLESHOOTING

### "Port already in use"
```bash
# Find what's using the port (e.g., 3001)
netstat -ano | findstr :3001  # Windows
lsof -i :3001                 # macOS
netstat -tlnp | grep :3001    # Linux

# Kill the process or modify ports in docker-compose.offline.yml
```

### "Services not starting"
```bash
# Check logs
docker compose -f docker-compose.offline.yml logs

# Restart
docker compose -f docker-compose.offline.yml restart
```

### "Out of memory"
```bash
# Clean Docker cache
docker system prune -a --volumes

# Allocate more RAM to Docker Desktop:
# Settings → Resources → Memory slider
```

### "Cannot connect to database"
```bash
# Verify postgres is running
docker compose -f docker-compose.offline.yml logs postgres

# Force rebuild
docker compose -f docker-compose.offline.yml up --build --force-recreate
```

---

## 💾 PERSISTENCE

| Component | Storage | Survives Restart |
|-----------|---------|------------------|
| Database | `postgres_data` volume | ✅ Yes |
| Cache | `redis_data` volume | ✅ Yes |
| Code changes | Bind mount `./src` | ✅ Yes |
| Frontend dist | Rebuild on start | ⚠️ Temporary |

To keep database between runs:
```bash
docker compose -f docker-compose.offline.yml down  # Don't use -v
# Restart with same volumes
docker compose -f docker-compose.offline.yml up -d
```

---

## 🎨 CUSTOMIZATION

### Change ports:
Edit `docker-compose.offline.yml`:
```yaml
fastapi:
  ports:
    - "8002:8001"  # Host:Container (8002 instead of 8001)

frontend:
  ports:
    - "3002:5173"  # Host:Container (3002 instead of 3001)
```

### Adjust memory limits:
```yaml
fastapi:
  deploy:
    resources:
      limits:
        memory: 2G  # Limit backend to 2GB
```

### Enable SSL (self-signed):
```bash
# Generate cert
openssl req -x509 -newkey rsa:4096 -keyout key.pem -out cert.pem -days 365 -nodes

# Use in docker-compose.offline.yml
command: uvicorn app:app --host 0.0.0.0 --port 8001 --ssl-keyfile=/src/key.pem --ssl-certfile=/src/cert.pem
```

---

## 🌐 OFFLINE MODE

This setup requires **internet ONLY during first build** to pull base images:
- python:3.12-slim
- node:20-alpine
- postgres:16-alpine
- redis:7.4-alpine

After images are pulled and cached, **no internet needed**. All future runs work offline.

### Verify cached locally:
```bash
docker images | grep -E "python|node|postgres|redis"
```

---

## 📈 PERFORMANCE TIPS

1. **Use .dockerignore** (already done) - Speeds up builds
2. **Enable BuildKit** (faster builds):
   ```bash
   export DOCKER_BUILDKIT=1
   ```
3. **Limit log size** - Add to docker-compose.offline.yml:
   ```yaml
   logging:
     driver: json-file
     options:
       max-size: 10m
       max-file: 3
   ```
4. **Use multi-stage builds** (already done) - Reduces image size

---

## ✨ NEXT STEPS

After dashboard is running:

1. **Test frontend changes:**
   - Edit a file in `./frontend/src`
   - Changes appear in browser within seconds

2. **Test backend API:**
   - Go to http://localhost:8001/docs
   - Try endpoints interactively

3. **Check database:**
   - Use PostgreSQL client:
     ```bash
     psql -h localhost -U drill_user -d drilling_db
     ```

4. **View logs in real-time:**
   ```bash
   docker compose -f docker-compose.offline.yml logs -f
   ```

---

## 🔐 SECURITY NOTE

The `.env` file contains default credentials. For production:
- Change all passwords in `.env`
- Use strong SECRET_KEY (32+ chars)
- Never commit `.env` to git
- Use secrets manager for deployment

---

## 📞 SUPPORT

For issues:
1. Check logs: `docker compose -f docker-compose.offline.yml logs`
2. Restart services: `docker compose -f docker-compose.offline.yml restart`
3. Check Docker Desktop daemon is running
4. Ensure 4GB+ RAM available

---

**Happy coding! 🚀**
