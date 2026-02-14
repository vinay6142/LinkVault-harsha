# Quick Deployment Guide

## ✅ Migration Complete!

Your app has been successfully migrated from **MongoDB to SQLite** and is ready for deployment!

**What Changed:**
- ✅ Database: MongoDB → SQLite (simpler, no external dependencies)
- ✅ All features working: Auth, uploads, password protection, themes
- ✅ Git repository initialized and committed
- ✅ Deployment configs created

## 🚀 Deploy in 5 Minutes

### Option 1: Railway.app (Recommended - FREE)

**Why Railway?**
- ✅ Free tier (500 hours/month)
- ✅ Automatic HTTPS
- ✅ Persistent storage for SQLite
- ✅ One-click deploy from GitHub
- ✅ Zero configuration needed

**Steps:**

1. **Create GitHub Repository**
   ```bash
   # Create a new repo on GitHub, then:
   cd /Users/harshavardhanperla/Desktop/DL
   git remote add origin https://github.com/YOUR_USERNAME/linkvault.git
   git push -u origin main
   ```

2. **Deploy Backend**
   - Go to https://railway.app and sign in with GitHub
   - Click "New Project" → "Deploy from GitHub repo"
   - Select your `linkvault` repository
   - Railway auto-detects Node.js
   - Click "Add variables" and add:
     ```
     JWT_SECRET=<paste-random-32-char-string>
     PORT=3000
     MAX_FILE_BYTES=20971520
     ```
   - Set **Root Directory** to `backend`
   - Deploy! Railway gives you a URL like: `https://linkvault-production.up.railway.app`

3. **Deploy Frontend**
   - In Railway, click "New" → "GitHub Repo" (same repo)
   - Set **Root Directory** to `frontend`
   - Add variable:
     ```
     VITE_API_BASE=https://your-backend-url.up.railway.app
     ```
   - Deploy! You get: `https://linkvault-frontend.up.railway.app`

4. **Update Backend CORS**
   - Go back to backend service in Railway
   - Add variable:
     ```
     FRONTEND_BASE_URL=https://your-frontend-url.up.railway.app
     ```
   - Redeploy backend

**Done!** Your app is live at the frontend URL.

---

### Option 2: Render.com (Also FREE)

1. **Push to GitHub** (same as above)

2. **Deploy via Blueprint**
   - Go to https://render.com
   - Click "New" → "Blueprint"
   - Connect your GitHub repo
   - Render reads `render.yaml` and deploys both services
   - Set environment variables in dashboard
   - Get URLs for both services

---

### Option 3: Vercel + Railway (Frontend on Vercel)

1. **Deploy Backend on Railway** (steps above)

2. **Deploy Frontend on Vercel**
   - Install Vercel CLI: `npm i -g vercel`
   - In frontend folder:
     ```bash
     cd frontend
     vercel --prod
     ```
   - Set `VITE_API_BASE` when prompted
   - Frontend deployed on Vercel's global CDN

---

## 🧪 Test Locally First

Both servers are already running:
- **Backend**: http://localhost:3000 ✅
- **Frontend**: http://localhost:5173 ✅
- **Network**: http://10.145.81.222:5173 ✅

Test features:
1. Register a new account
2. Upload text/file
3. Set password protection
4. Try theme toggle
5. Delete uploads from dashboard

---

## 📝 Next Steps

1. **Choose a deployment platform** (Railway recommended)
2. **Create GitHub repo and push code**
3. **Follow platform-specific steps above**
4. **Test deployed app**
5. **Share your live URL!**

---

## 🔧 Environment Variables Reference

**Backend (.env):**
```env
PORT=3000
JWT_SECRET=your-32-character-random-string
FRONTEND_BASE_URL=https://your-frontend-url.com
MAX_FILE_BYTES=20971520
```

**Frontend (.env):**
```env
VITE_API_BASE=https://your-backend-url.com
```

---

## 💾 Database Backups

SQLite database is a single file: `backend/linkvault.db`

**Railway:** Enable persistent volumes (automatic)
**Render:** Persistent disk attached (in config)
**VPS:** Use cron to copy file daily:
```bash
# Backup script
cp linkvault.db "linkvault-backup-$(date +%Y%m%d).db"
```

---

## 🎉 You're Ready!

Everything is set up and working. Just pick a platform and deploy!

Need help? Check [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed guides.
