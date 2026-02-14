# LinkVault - Secure File Sharing

A modern, secure file-sharing application with user authentication, built with React, Node.js, and SQLite.

## Features

- 🔐 **User Authentication** - Register, login, and manage your uploads
- 📝 **Text & File Sharing** - Share text snippets or files up to 20MB
- 🔒 **Password Protection** - Optionally password-protect your content
- ⏱️ **Custom Expiry** - Set when your content should expire
- 👁️ **View Limits** - Control max views or enable one-time viewing
- 🌓 **Dark/Light Mode** - Sleek UI with theme switching
- 🗑️ **Auto Cleanup** - Expired content automatically deleted

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router
- **Backend**: Node.js, Express, SQLite (better-sqlite3)
- **Auth**: JWT tokens, bcrypt password hashing

## Local Development

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Setup

1. **Clone and install dependencies**
   ```bash
   # Backend
   cd backend
   npm install
   
   # Frontend
   cd ../frontend
   npm install
   ```

2. **Configure environment**
   
   Create `backend/.env`:
   ```env
   PORT=3000
   FRONTEND_BASE_URL=http://localhost:5173
   MAX_FILE_BYTES=20971520
   JWT_SECRET=your-secret-key-change-this
   ```
   
   Create `frontend/.env`:
   ```env
   VITE_API_BASE=http://localhost:3000
   ```

3. **Run the application**
   ```bash
   # Terminal 1 - Backend
   cd backend
   npm start
   
   # Terminal 2 - Frontend  
   cd frontend
   npm run dev
   ```

4. **Access the app**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:3000

## Deployment

### Option 1: Railway (Recommended - Easiest)

1. **Push to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin <your-repo-url>
   git push -u origin main
   ```

2. **Deploy Backend**
   - Go to [Railway.app](https://railway.app)
   - Click "New Project" → "Deploy from GitHub repo"
   - Select your repo
   - Set root directory to `backend`
   - Add environment variables:
     ```
     PORT=3000
     JWT_SECRET=<generate-random-string>
     MAX_FILE_BYTES=20971520
     FRONTEND_BASE_URL=<will-be-frontend-url>
     ```
   - Railway will auto-deploy
   - Copy the backend URL (e.g., `https://your-app.up.railway.app`)

3. **Deploy Frontend**
   - Click "New" → "Deploy from GitHub repo" again
   - Select same repo
   - Set root directory to `frontend`
   - Add environment variable:
     ```
     VITE_API_BASE=<your-backend-url>
     ```
   - Railway will build and deploy

4. **Update CORS**
   - Update `FRONTEND_BASE_URL` in backend env to your frontend URL
   - Redeploy backend

### Option 2: Render.com

1. **Push to GitHub** (same as above)

2. **Deploy using Blueprint**
   - Go to [Render.com](https://render.com)
   - Click "New" → "Blueprint"
   - Connect your GitHub repo
   - Render will use the `render.yaml` in the root
   - Set environment variables in the dashboard
   - Both services deploy automatically

### Option 3: VPS (DigitalOcean, Linode, etc.)

1. **Setup server**
   ```bash
   # Install Node.js
   curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
   sudo apt-get install -y nodejs
   
   # Install PM2
   sudo npm install -g pm2
   ```

2. **Deploy application**
   ```bash
   # Clone repo
   git clone <your-repo-url>
   cd linkvault
   
   # Setup backend
   cd backend
   npm install --production
   pm2 start src/index.js --name linkvault-backend
   
   # Setup frontend
   cd ../frontend
   npm install
   npm run build
   sudo npm install -g serve
   pm2 start "serve -s dist -p 5173" --name linkvault-frontend
   
   # Save PM2 config
   pm2 save
   pm2 startup
   ```

3. **Setup Nginx** (recommended)
   ```nginx
   server {
       listen 80;
       server_name yourdomain.com;
       
       location / {
           proxy_pass http://localhost:5173;
       }
       
       location /api {
           proxy_pass http://localhost:3000;
       }
   }
   ```

## Database

The app uses SQLite for simplicity and ease of deployment:
- Database file: `backend/linkvault.db`
- Automatic schema creation on first run
- Persistent volume recommended for production
- Handles 100+ concurrent users easily

## Environment Variables

### Backend
- `PORT` - Server port (default: 3000)
- `JWT_SECRET` - Secret for JWT tokens (required in production)
- `FRONTEND_BASE_URL` - Frontend URL for CORS
- `MAX_FILE_BYTES` - Max file upload size (default: 20MB)
- `DB_PATH` - Custom SQLite database path (optional)

### Frontend
- `VITE_API_BASE` - Backend API URL

## Production Checklist

- [ ] Set strong `JWT_SECRET`
- [ ] Configure proper CORS origins
- [ ] Enable HTTPS (use Cloudflare, Let's Encrypt)
- [ ] Set up database backups (copy `.db` file regularly)
- [ ] Configure file size limits based on your needs
- [ ] Set up monitoring (e.g., UptimeRobot)
- [ ] Consider CDN for static assets

## File Structure

```
linkvault/
├── backend/
│   ├── src/
│   │   ├── index.js      # Express server
│   │   ├── db.js         # SQLite database
│   │   ├── auth.js       # JWT authentication
│   │   └── cleanup.js    # Expired content cleanup
│   ├── uploads/          # Uploaded files
│   ├── linkvault.db      # SQLite database (auto-created)
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx       # Main React app
│   │   ├── Logo.jsx      # Logo component
│   │   └── main.jsx      # React entry point
│   ├── dist/             # Production build
│   └── package.json
└── render.yaml           # Render deployment config
```

## Security Features

- JWT authentication with httpOnly cookies
- Bcrypt password hashing (10 rounds)
- CORS protection
- File size validation
- Content-Type validation
- SQL injection protection (parameterized queries)
- XSS protection (React's built-in escaping)

## Performance

- SQLite with WAL mode for better concurrency
- Automatic cleanup of expired content
- Efficient file streaming for downloads
- Production builds optimized with Vite

## License

MIT

## Support

For issues, please create a GitHub issue or contact the maintainer.
