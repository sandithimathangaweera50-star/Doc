# Coolify Docker Deployment Guide

## 📦 Deploying Backend Updates to Coolify

Coolify uses Docker containers, so we need to deploy through Git or build a Docker image.

## 🎯 Deployment Method Options

### **Method 1: Git Repository Deployment (RECOMMENDED)**

This is the easiest way to deploy to Coolify.

#### Step 1: Push to Git Repository

```bash
# If you haven't initialized git
git init
git add server.cjs database/ run-attendance-migration.cjs package.json
git commit -m "Update: Simplified attendance system"

# Push to your repository (GitHub/GitLab/Bitbucket)
git remote add origin https://github.com/your-username/your-repo.git
git push -u origin main
```

#### Step 2: Deploy in Coolify Dashboard

1. **Login to Coolify** (https://your-coolify-domain.com)
2. **Go to your application**
3. **Click "Deploy" button**
4. Coolify will automatically:
   - Pull latest code from Git
   - Build Docker container
   - Run database migrations (if configured)
   - Restart the application

#### Step 3: Run Database Migration

**Option A: Via Coolify SSH Terminal**
1. In Coolify, click your app → **Terminal** tab
2. Run migration:
```bash
node run-attendance-migration.cjs
```

**Option B: Via SSH to server**
```bash
ssh user@your-server.com
cd /path/to/coolify/apps/your-app
docker exec -it <container-name> node run-attendance-migration.cjs
```

---

### **Method 2: Direct File Upload to Server**

If you can't use Git, upload files directly:

#### Step 1: Upload via SFTP/SCP

```bash
# Upload zip file
scp backend-update.zip user@your-server.com:/tmp/

# SSH to server
ssh user@your-server.com

# Find your app's volume/directory
cd /var/lib/docker/volumes/
# or check Coolify app settings for the path
```

#### Step 2: Extract and Copy Files

```bash
# Unzip
cd /tmp
unzip backend-update.zip

# Find Coolify app container
docker ps | grep your-app-name

# Copy files to container
docker cp server.cjs <container-id>:/app/
docker cp database/ <container-id>:/app/
docker cp run-attendance-migration.cjs <container-id>:/app/
```

#### Step 3: Run Migration

```bash
# Execute migration inside container
docker exec -it <container-id> node run-attendance-migration.cjs

# Restart container
docker restart <container-id>
```

---

### **Method 3: Build Custom Docker Image**

For full control, build and push a Docker image.

#### Step 1: Create Dockerfile (if not exists)

Create `Dockerfile` in your project root:

```dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install --production

# Copy application files
COPY server.cjs ./
COPY database/ ./database/
COPY run-attendance-migration.cjs ./
COPY .env ./

# Expose port
EXPOSE 3001

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3001/api/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start application
CMD ["node", "server.cjs"]
```

#### Step 2: Create .dockerignore

```
node_modules
npm-debug.log
.git
.env.example
*.md
dist/
test/
*.log
.DS_Store
```

#### Step 3: Build and Push Image

```bash
# Build image
docker build -t your-dockerhub-username/lolc-backend:latest .

# Test locally
docker run -p 3001:3001 --env-file .env your-dockerhub-username/lolc-backend:latest

# Push to Docker Hub
docker login
docker push your-dockerhub-username/lolc-backend:latest
```

#### Step 4: Deploy in Coolify

1. **In Coolify Dashboard:**
   - Go to Applications → Your App
   - Click **"Settings"**
   - Change **"Docker Image"** to: `your-dockerhub-username/lolc-backend:latest`
   - Click **"Save"**
   - Click **"Deploy"**

2. **Run Migration:**
   - Open Terminal in Coolify
   - Run: `node run-attendance-migration.cjs`

---

## 🔧 Coolify-Specific Configuration

### Environment Variables in Coolify

1. Go to your app → **Environment Variables** tab
2. Make sure these are set:

```bash
DB_HOST=your-mysql-service-name
DB_USER=root
DB_PASSWORD=your_db_password
DB_NAME=lolc
VITE_JWT_SECRET=your_jwt_secret
NODE_ENV=production
PORT=3001
```

### Database Service Connection

If MySQL is a separate Coolify service:
```bash
DB_HOST=mysql  # Use the Coolify service name
# or
DB_HOST=host.docker.internal  # To connect to host machine
```

### Run Migration on Startup

Add to your `package.json`:

```json
{
  "scripts": {
    "start": "node run-attendance-migration.cjs && node server.cjs",
    "server": "node server.cjs"
  }
}
```

Then in Coolify, set **Start Command** to: `npm start`

---

## ✅ Verification Checklist

After deployment:

### 1. Check Container Logs
```bash
# In Coolify UI: Logs tab
# Or via command:
docker logs <container-id>
```

Look for:
```
🚀 Server running on port 3001
📊 API available at http://localhost:3001/api
```

### 2. Test Health Endpoint
```bash
curl https://your-domain.com/api/health
# Should return: {"status":"healthy"}
```

### 3. Test Attendance API
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" \
     https://your-domain.com/api/attendance/permissions
```

### 4. Check Database Migration
```bash
# SSH to server
docker exec -it <mysql-container> mysql -u root -p

# In MySQL:
USE lolc;
SHOW TABLES LIKE 'attendance%';
SELECT * FROM permissions WHERE id IN ('p065', 'p066');
```

---

## 🐛 Common Issues & Solutions

### Issue 1: "Cannot connect to database"

**Solution:**
```bash
# Check if MySQL service is running
docker ps | grep mysql

# Test connection from app container
docker exec -it <app-container> sh
nc -zv mysql 3306

# Update DB_HOST in Coolify env vars
DB_HOST=mysql  # Or your Coolify MySQL service name
```

### Issue 2: "Migration fails"

**Solution:**
```bash
# Run migration manually with verbose output
docker exec -it <container> node run-attendance-migration.cjs

# Or connect to MySQL directly
docker exec -it <mysql-container> mysql -u root -p lolc < database/migrations/015_simplified_attendance.sql
```

### Issue 3: "Server won't start"

**Solution:**
```bash
# Check logs
docker logs <container-id> --tail 100

# Check if port is available
docker exec -it <container> netstat -tlnp | grep 3001

# Verify files were copied
docker exec -it <container> ls -la /app/
```

### Issue 4: "Old code still running"

**Solution:**
```bash
# Force rebuild without cache
# In Coolify: Settings → Build Pack → Clear Build Cache
# Then redeploy

# Or manually:
docker system prune -a
# Then redeploy in Coolify
```

---

## 🔄 Rollback Process

If deployment fails:

### In Coolify Dashboard:
1. Go to **Deployments** tab
2. Find previous successful deployment
3. Click **"Redeploy"** on that version

### Via Command Line:
```bash
# Restore database
docker exec -i <mysql-container> mysql -u root -p lolc < backup.sql

# Revert to previous image
docker pull your-dockerhub-username/lolc-backend:previous-tag
docker tag your-dockerhub-username/lolc-backend:previous-tag your-dockerhub-username/lolc-backend:latest

# Restart in Coolify
```

---

## 📊 Performance Optimization

### Enable Docker Layer Caching

In your Dockerfile:
```dockerfile
# Copy package.json first (cached layer)
COPY package*.json ./
RUN npm ci --production

# Then copy code (changes frequently)
COPY . .
```

### Use Multi-stage Build

```dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM node:18-alpine
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY . .
CMD ["node", "server.cjs"]
```

---

## 🎯 Recommended Deployment Workflow

**For Regular Updates:**

1. **Develop locally** → Test changes
2. **Commit to Git** → Push to repository
3. **Coolify Auto-deploy** → Triggered by Git push (if webhook configured)
4. **Run migration** → Via Coolify terminal if needed
5. **Verify** → Check logs and test endpoints

**For Hotfixes:**

1. **SSH to server** → Direct access
2. **Edit files** → `docker exec -it <container> vi server.cjs`
3. **Restart** → `docker restart <container>`
4. **Commit changes** → Update Git repo later

---

## 📞 Need Help?

- **Coolify Docs**: https://coolify.io/docs
- **Docker Docs**: https://docs.docker.com
- **Check Coolify Discord**: Community support

---

**Remember**: Always backup your database before deploying!

```bash
docker exec <mysql-container> mysqldump -u root -p lolc > backup-$(date +%Y%m%d-%H%M%S).sql
```
