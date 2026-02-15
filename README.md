NAME : PERLA HARSHAVARDHAN
ROLL : 25CS60R72

# LinkVault

Share files and text with expiring links. Supports passwords, view limits, and user accounts.

## What It Does

- Upload text or files (max 20MB)
- Get a unique link that expires
- Optional: protect with password, set view limits, one-time access
- Track your uploads in a personal dashboard (if logged in)
- Dark mode support

## Tech Stack

**Frontend:** React, Vite, React Router, Tailwind CSS  
**Backend:** Node.js, Express, SQLite, JWT  
**Libraries:** Multer (uploads), bcrypt (passwords), Zod (validation), nanoid (IDs)

-----------------------------------------------------------
## Setup Instructions

You need Node.js v16+. No database installation required.

### Backend

```bash
cd backend
npm install
node src/index.js
```

Server runs on `http://localhost:3000` (accessible on network)

### Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs on `http://localhost:5173`

### Production Build

```bash
cd frontend
npm run build
npx serve -s dist -p 5173
```

-----------------------------------------------------------
## API Overview

All endpoints return JSON. Authenticated endpoints need login cookie.

### Auth

**POST /api/auth/register**
```json
{ "username": "john", "email": "john@example.com", "password": "pass123" }
```

**POST /api/auth/login**
```json
{ "username": "john", "password": "pass123" }
```

**POST /api/auth/logout** - Clears session

**GET /api/auth/me** - Returns current user (authenticated)

### Uploads

**POST /api/upload** (multipart/form-data)
- `text` or `file` (one required)
- `expiresAt` - ISO datetime (optional, defaults to +10 min)
- `password` - Protect link (optional)
- `maxViews` - View limit (optional)
- `isOneTime` - true/false (optional)

Returns: `{ "id": "abc123", "url": "http://...", "expiresAt": "..." }`

**GET /api/user/uploads** - List your uploads (authenticated)

**GET /api/content/:id?password=xxx** - View content

**GET /api/content/:id/download?password=xxx** - Download file

**DELETE /api/content/:id** - Delete your upload (authenticated)


------------------------------------------------------------

## Design Decisions

### Why SQLite?

- Single file database - easier to deploy
- No separate server to manage
- Fast for this use case (simple lookups)
- Free, no vendor lock-in
- Backup = copy file

Tradeoff: Won't scale to millions of users, but that's not the goal.

### Authentication

JWT in httpOnly cookies instead of localStorage:
- Can't be stolen by JavaScript (XSS protection)
- Sent automatically with requests
- 7 day expiry

Passwords hashed with bcrypt (10 rounds).

### File Storage

Files saved to disk (`backend/uploads/`) instead of database:
- Faster file serving
- Keeps database small
- No cloud storage costs
- Simple

Downside: Harder to scale horizontally (would need shared storage).

### View Limits

Three types:
1. **Expiry time** - All uploads expire (default 10 min)
2. **Max views** - Delete after X accesses
3. **One-time** - Delete after first view

View count increments on successful GET. If limit hit, content deleted immediately.

### Cleanup

Background job runs every 60 seconds to delete expired content. Simple setInterval in Node. Content might exist ~60 seconds past expiry. Good enough.

### Security

- nanoid IDs (12 chars = ~3 trillion combinations)
- No public listing of uploads
- CORS restricted to frontend
- File size limited to 20MB
- Input validation with Zod
- Only owners can delete their uploads

### Anonymous vs Authenticated

Uploads work without login (quick sharing). But:
- Anonymous uploads can't be deleted manually
- Only logged-in users see dashboard
- Only owners can delete authenticated uploads



------------------------------------------------------------
## Assumptions and Limitations

### Assumptions

1. 10 minute default expiry is enough for most sharing
2. 20MB file limit is reasonable
3. People want quick sharing without mandatory signup
4. Local timezone for expiry selection is fine (converted to UTC)
5. Single server deployment

### Limitations

1. **No horizontal scaling** - Files on local disk, one server only
2. **20MB file limit** - No large videos
3. **100k character limit** for text
4. **No editing** - Upload is immutable, delete and re-upload to change
5. **Delete rules** - Anonymous uploads can't be deleted manually
6. **No password strength enforcement** - Users can set weak passwords
7. **View count not foolproof** - Only tracks API access
8. **No virus scanning** - Files not checked for malware
9. **SQLite write serialization** - Heavy upload traffic might queue
10. **No rate limiting** - Can be spammed
11. **Cleanup not instant** - Up to 60 sec delay after expiry
12. **No analytics** - Can't track usage stats

### What's Missing (Future Additions)

- Email notifications
- S3/cloud storage
- QR code generation
- Bulk upload
- File preview
- Share analytics
- Rate limiting
- Admin panel

## Project Structure

```
backend/
  src/
    index.js    - Express server, routes
    db.js       - SQLite models
    auth.js     - JWT middleware
    cleanup.js  - Background job
  uploads/      - File storage
  linkvault.db  - SQLite file

frontend/
  src/
    App.jsx     - Main component
    Logo.jsx    - SVG logo
    index.css   - Tailwind
```

## Database Schema

**users**
```sql
id (int PK), username, email, password (bcrypt), createdAt
```

**uploads**
```sql
id (text PK), type (text|file), textContent, filePath, fileName,
mimeType, sizeBytes, createdAt, expiresAt, password (bcrypt),
viewCount, maxViews, isOneTime, userId (nullable)
```

Indexes on: expiresAt, userId

## Error Codes

- 400 - Bad input
- 401 - Not logged in / wrong password
- 403 - Expired / no access
- 404 - Not found
- 413 - File too large
- 500 - Server error

# LinkVault
# LinkVault
# LinkVault
