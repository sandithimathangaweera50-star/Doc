# 🚀 Quick Deployment Guide for Coolify

## ⚡ Fastest Method: Git Push

### 1. Push to Git Repository
```bash
git add .
git commit -m "Update: Simplified attendance system"
git push origin main
```

### 2. In Coolify Dashboard
1. Login to Coolify
2. Go to your application
3. Click **"Deploy"** button
4. Wait for build to complete

### 3. Run Migration (One-time)
Click **"Terminal"** in Coolify → Run:
```bash
node run-attendance-migration.cjs
```

✅ **Done!** Your backend is updated.

---

## 🐳 Alternative: Docker Hub

### 1. Build & Push Image
```bash
# Build
docker build -t YOUR_USERNAME/lolc-backend:latest .

# Test locally
docker run -p 3001:3001 --env-file .env YOUR_USERNAME/lolc-backend:latest

# Push
docker login
docker push YOUR_USERNAME/lolc-backend:latest
```

### 2. Update Coolify
1. Go to Application → **Settings**
2. Change **Docker Image**: `YOUR_USERNAME/lolc-backend:latest`
3. Click **"Save"** → **"Deploy"**

### 3. Run Migration
Terminal → `node run-attendance-migration.cjs`

---

## 📂 Manual File Upload

### 1. Upload Files via SCP
```bash
scp backend-update.zip user@server:/tmp/
```

### 2. SSH & Extract
```bash
ssh user@server
cd /tmp
unzip backend-update.zip

# Find container
docker ps | grep your-app

# Copy files
docker cp server.cjs CONTAINER_ID:/app/
docker cp database/ CONTAINER_ID:/app/
docker cp run-attendance-migration.cjs CONTAINER_ID:/app/

# Run migration
docker exec -it CONTAINER_ID node run-attendance-migration.cjs

# Restart
docker restart CONTAINER_ID
```

---

## ✅ Verify Deployment

### Check Logs
In Coolify → **Logs** tab or:
```bash
docker logs CONTAINER_ID
```

### Test API
```bash
curl https://your-domain.com/api/health
curl -H "Authorization: Bearer TOKEN" https://your-domain.com/api/attendance/permissions
```

---

## 🔙 Rollback

In Coolify → **Deployments** → Select previous version → **"Redeploy"**

---

## 📦 Files in Package

- `server.cjs` - Updated backend
- `database/migrations/015_simplified_attendance.sql` - DB schema
- `run-attendance-migration.cjs` - Migration script
- `Dockerfile` - Docker configuration
- `.dockerignore` - Build optimization
- `docker-compose.yml` - Local testing
- `BACKEND_DEPLOYMENT_GUIDE.md` - Full guide
- `COOLIFY_DOCKER_DEPLOYMENT.md` - Docker details

---

## 🆘 Need Help?

**Container won't start?**
```bash
docker logs CONTAINER_ID --tail 50
```

**Database connection fails?**
- Check `DB_HOST` in Coolify env vars
- Use service name (e.g., `mysql`) not `localhost`

**Migration errors?**
```bash
# Run manually
docker exec -it MYSQL_CONTAINER mysql -u root -p lolc < database/migrations/015_simplified_attendance.sql
```

---

**Choose the method that works best for your setup!** 🎯
