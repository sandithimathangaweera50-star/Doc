# Deploy to Coolify WITHOUT Docker Desktop

Since you don't have Docker installed locally, use this method:

## 📦 Method: Upload Files to Coolify Server

### Step 1: Upload the Zip File

Use WinSCP, FileZilla, or command line:

**Using PowerShell (Windows):**
```powershell
# You'll need an SSH client. If you have Git Bash installed, use it.
# Or install: https://winscp.net/eng/download.php

# Upload using SCP (if available):
scp backend-update.zip root@72.60.111.122:/tmp/
```

**Using WinSCP (GUI):**
1. Download: https://winscp.net/eng/download.php
2. Install and open WinSCP
3. Connect to:
   - Host: `72.60.111.122`
   - Port: `22`
   - User: `root` (or your user)
   - Password: (your server password)
4. Upload `backend-update.zip` to `/tmp/` folder

---

### Step 2: Build on Server

**SSH to Server:**

**Option A: Using PuTTY:**
1. Download: https://www.putty.org/
2. Connect to: `72.60.111.122`
3. Login with your credentials

**Option B: Using Windows Terminal/PowerShell:**
```powershell
ssh root@72.60.111.122
```

**Then run these commands:**
```bash
# Extract files
cd /tmp
unzip backend-update.zip -d lolc-backend
cd lolc-backend

# Build Docker image on server
docker build -t lolc-backend:latest .

# Verify image was created
docker images | grep lolc-backend
```

---

### Step 3: Deploy in Coolify UI

1. **Login to Coolify**: http://72.60.111.122:8000

2. **Create New Resource**:
   - Click **"+ New"** → **"Application"**
   - Select **"Docker Image"**

3. **Configuration**:
   - **Image**: `lolc-backend:latest`
   - **Registry**: Leave empty (local image)
   - **Port**: `3001`

4. **Environment Variables**:
   ```
   DB_HOST=mysql
   DB_USER=root
   DB_PASSWORD=YOUR_PASSWORD
   DB_NAME=lolc
   VITE_JWT_SECRET=YOUR_SECRET
   PORT=3001
   NODE_ENV=production
   ```

5. **Deploy**

---

### Step 4: Run Migration

In Coolify → Your App → **Terminal**:
```bash
node run-attendance-migration.cjs
```

---

## ✅ Verify Deployment

```bash
curl http://72.60.111.122:3001/api/health
```

Should return: `{"status":"healthy"}`

---

## 🔄 For Future Updates

1. Upload new `backend-update.zip`
2. SSH to server
3. Rebuild: `docker build -t lolc-backend:latest .`
4. In Coolify: Click "Restart"
