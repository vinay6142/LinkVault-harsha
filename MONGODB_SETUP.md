# LinkVault - MongoDB Setup Guide

## Option 1: Install MongoDB Locally (Recommended for Development)

### macOS

1. Install MongoDB using Homebrew:
```bash
brew tap mongodb/brew
brew install mongodb/brew/mongodb-community
```

2. Start MongoDB service:
```bash
brew services start mongodb/brew/mongodb-community
```

3. Verify MongoDB is running:
```bash
mongosh
```

### Linux (Ubuntu/Debian)

1. Import MongoDB public GPG key:
```bash
curl -fsSL https://www.mongodb.org/static/pgp/server-7.0.asc | sudo gpg --dearmor -o /usr/share/keyrings/mongodb-archive-keyring.gpg
```

2. Add MongoDB repository:
```bash
echo "deb [ signed-by=/usr/share/keyrings/mongodb-archive-keyring.gpg ] https://repo.mongodb.org/apt/ubuntu $(lsb_release -cs)/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list
```

3. Install MongoDB:
```bash
sudo apt-get update
sudo apt-get install -y mongodb-org
```

4. Start MongoDB:
```bash
sudo systemctl start mongod
sudo systemctl enable mongod
```

### Windows

1. Download MongoDB installer from: https://www.mongodb.com/try/download/community
2. Run the installer and follow the setup wizard
3. MongoDB will start automatically as a service

## Option 2: Use MongoDB Atlas (Cloud - Free Tier Available)

1. Go to https://www.mongodb.com/cloud/atlas/register
2. Create a free account
3. Create a new cluster (Free tier: M0)
4. Click "Connect" and choose "Connect your application"
5. Copy the connection string
6. Update your `.env` file:

```env
MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/linkvault?retryWrites=true&w=majority
```

Replace `username`, `password`, and the cluster URL with your actual credentials.

## Verify MongoDB Connection

Once MongoDB is set up, test the connection:

```bash
cd backend
node -e "const mongoose = require('mongoose'); mongoose.connect('mongodb://localhost:27017/linkvault').then(() => { console.log('Connected!'); process.exit(0); }).catch(err => { console.error('Error:', err); process.exit(1); });"
```

## Starting the Application

### Backend
```bash
cd backend
npm run dev
```

You should see:
```
MongoDB connected successfully
LinkVault backend running on port 3000
```

### Frontend
```bash
cd frontend
npm run dev
```

Access the application at: http://localhost:5173

## Troubleshooting

### MongoDB Connection Error
- Ensure MongoDB is running: `brew services list` (macOS) or `sudo systemctl status mongod` (Linux)
- Check the connection string in `.env` file
- For Atlas: Whitelist your IP address in Network Access settings

### Port Already in Use
- Backend: Change `PORT` in backend/.env
- Frontend: Change port in vite.config.js

### Cannot Find Module
- Run `npm install` in both backend and frontend directories
