# LinkVault

A secure file and text sharing platform with user authentication. Upload files or text, share via unique links, and control access with passwords, view limits, and automatic expiration.

## Features

### Core Functionality
- Upload plain text or files (up to 20MB)
- Generate unique, shareable links with custom expiration
- User authentication system (register/login with JWT)
- Personal dashboard to manage your uploads
- Light and dark mode theme support

### Security & Access Control
- Password-protected links (bcrypt hashing)
- One-time view links (auto-delete after first access)
- Maximum view count limits
- Manual delete for authenticated uploads
- Automatic cleanup of expired content
- Unique IDs prevent guessing (nanoid)

## Tech Stack

### Frontend
- React 18
- Vite 5.4
- React Router DOM v6
- Tailwind CSS (with dark mode)

### Backend
- Node.js
- Express.js
- SQLite (better-sqlite3)
- JWT authentication (httpOnly cookies)
- Multer (file uploads)
- Zod (validation)
- bcrypt (password hashing)
- nanoid (unique ID generation)

## Prerequisites

- Node.js (v16 or higher)
- No database installation needed (uses SQLite file)

## Setup Instructions

### 1. Clone the repository

```bash
git clone <repository-url>
cd DL
```

### 2. Backend Setup

```bash
cd backend
npm install
```

The backend uses SQLite, so no separate database installation is required. A `linkvault.db` file will be created automatically on first run.

Start the backend server:
```bash
node src/index.js
```

The server will run on port 3000 and listen on all network interfaces (0.0.0.0), making it accessible from other devices on your network.

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend will be available at `http://localhost:5173`

### Quick Start (Both Servers)

From the project root:

```bash
# Terminal 1 - Backend
cd backend && node src/index.js

# Terminal 2 - Frontend  
cd frontend && npm run dev
```

### Production Build

Build the frontend for production:
```bash
cd frontend
npm run build
npx serve -s dist -p 5173
```

## API Overview

### Authentication Endpoints

#### `POST /api/auth/register`
Create a new user account

**Request:**
```json
{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "securepassword123"
}
```

**Response:**
```json
{
  "message": "User registered successfully",
  "user": {
    "id": 1,
    "username": "john_doe",
    "email": "john@example.com"
  }
}
```

#### `POST /api/auth/login`
Login to existing account

**Request:**
```json
{
  "email": "john@example.com",
  "password": "securepassword123"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "user": {
    "id": 1,
    "username": "john_doe",
    "email": "john@example.com"
  }
}
```

Sets an httpOnly cookie with JWT token (7-day expiry).

#### `POST /api/auth/logout`
Logout and clear authentication cookie

**Response:**
```json
{
  "message": "Logged out successfully"
}
```

#### `GET /api/auth/me`
Get current authenticated user (requires login)

**Response:**
```json
{
  "user": {
    "id": 1,
    "username": "john_doe",
    "email": "john@example.com",
    "createdAt": 1707926400000
  }
}
```

### Content Endpoints

#### `GET /api/health`
Health check endpoint

**Response:**
```json
{
  "status": "ok"
}
```

#### `POST /api/upload`
Upload text or file (authentication optional)

**Request:**
- Method: `POST`
- Content-Type: `multipart/form-data`
- Body:
  - `text` (optional): Text content to share
  - `file` (optional): File to upload
  - `expiresAt` (optional): ISO 8601 datetime string
  - `password` (optional): Password to protect the link
  - `maxViews` (optional): Maximum number of views allowed
  - `isOneTime` (optional): true/false - delete after first access

**Response:**
```json
{
  "id": "abc123xyz",
  "url": "http://localhost:5173/view/abc123xyz",
  "expiresAt": "2026-02-13T10:30:00.000Z"
}
```

#### `GET /api/user/uploads`
Get all uploads for logged-in user (requires authentication)

**Response:**
```json
{
  "uploads": [
    {
      "id": "abc123xyz",
      "type": "file",
      "fileName": "document.pdf",
      "createdAt": 1707926400000,
      "expiresAt": 1707927000000,
      "viewCount": 3,
      "maxViews": 10,
      "hasPassword": true
    }
  ]
}
```

#### `GET /api/content/:id`
Retrieve content metadata (password required if protected)

**Query Parameters:**
- `password` (optional): Password for protected content

**Response (text):**
```json
{
  "id": "abc123xyz",
  "type": "text",
  "text": "Hello, World!",
  "createdAt": "2026-02-13T10:20:00.000Z",
  "expiresAt": "2026-02-13T10:30:00.000Z",
  "viewCount": 1,
  "maxViews": 5
}
```

**Response (file):**
```json
{
  "id": "abc123xyz",
  "type": "file",
  "fileName": "document.pdf",
  "mimeType": "application/pdf",
  "sizeBytes": 1024000,
  "createdAt": "2026-02-13T10:20:00.000Z",
  "expiresAt": "2026-02-13T10:30:00.000Z",
  "downloadUrl": "/api/content/abc123xyz/download",
  "viewCount": 2,
  "maxViews": 10
}
```

#### `GET /api/content/:id/download`
Download uploaded file (password required if protected)

**Query Parameters:**
- `password` (optional): Password for protected content

**Response:** File download

#### `DELETE /api/content/:id`
Delete an upload (requires authentication and ownership)

**Response:**
```json
{
  "message": "Content deleted successfully"
}
```

Anonymous uploads (created without login) cannot be deleted by anyone.

## Design Decisions

### Why SQLite Over MongoDB

Initially planned to use MongoDB, but switched to SQLite for several practical reasons:

**Simplicity**: No separate database server to install or manage. The entire database is just a single file (`linkvault.db`) that travels with the code. This makes deployment significantly easier - just push to a hosting platform and you're done.

**Performance**: For this application's scale, SQLite is actually faster for read-heavy operations. Since we're mostly fetching individual uploads by ID, SQLite's B-tree indexes are perfect.

**Portability**: The whole database fits in one file. Want to backup? Copy the file. Want to migrate servers? Move the file. It's that simple.

**Zero Configuration**: No connection strings, no authentication setup, no cluster management. Just require the library and start using it.

**Cost**: Completely free with no vendor lock-in. No Atlas credits to worry about, no unexpected bills.

The main tradeoff is scalability - if this needed to handle millions of concurrent users, MongoDB would be better. But for a file-sharing tool where each request is independent, SQLite handles it beautifully.

### Authentication Architecture

Went with JWT tokens stored in httpOnly cookies rather than localStorage:

**Security**: HttpOnly cookies can't be accessed by JavaScript, preventing XSS attacks from stealing tokens. This is crucial since we're handling file uploads where malicious scripts could be embedded.

**Automatic Handling**: Cookies are sent automatically with every request - no need to manually add Authorization headers in every fetch call.

**Expiration**: 7-day expiry strikes a balance between security and user convenience. Users don't have to log in constantly, but tokens don't live forever.

Used bcrypt with 10 rounds for password hashing - industry standard that balances security with performance. More rounds would be more secure but slower, fewer would be faster but riskier.

### Password Protection Implementation

When a user protects a link with a password, we hash it with bcrypt before storing. This means even if someone gets database access, they can't see the actual passwords.

The password check happens server-side - the frontend sends the password attempt, and the backend uses `bcrypt.compare()` to verify. Never send the hash to the frontend.

One interesting decision: password-protected content doesn't increment the view count until the correct password is entered. This prevents someone from burning through the maxViews limit by just guessing passwords.

### File Storage Strategy

Files are stored on the local filesystem in `backend/uploads/` rather than embedding in the database or using cloud storage:

**Performance**: Streaming files from disk is faster than retrieving from database BLOBs, especially for larger files.

**Database Size**: Keeping files separate means the database stays small and fast. SQLite performance degrades with very large databases.

**Cost**: No S3 or cloud storage fees. For a student project or small deployment, this matters.

**Simplicity**: One less service to configure and maintain.

The downside is that horizontal scaling becomes tricky - if you run multiple server instances, they'd need shared storage. For this use case, that's an acceptable limitation.

Filenames are sanitized by removing special characters and adding timestamps to prevent collisions. The original filename is stored in the database metadata for display purposes.

### View Counting & Limits

Implemented three types of access control:

1. **One-time view**: Auto-deletes after first access. Perfect for sharing sensitive info you want to ensure is only seen once.

2. **Max views**: Limits total accesses. Once hit, content is deleted. Useful for controlling distribution.

3. **Timed expiry**: All content has an expiration date. Even if view limits aren't hit, it'll eventually be cleaned up.

View counting happens in the GET endpoint - each successful retrieval increments the counter. If it hits maxViews, the content is immediately deleted. This is atomic in SQLite, preventing race conditions.

### Background Cleanup Job

A simple setInterval() runs every 60 seconds to clean up expired content:

```javascript
setInterval(() => {
  // Find & delete expired uploads
  // Delete associated files
}, 60000)
```

This runs in the same Node process as the server. For a production system with multiple instances, you'd want a separate cron job, but for this scale it works fine.

The 60-second interval means content might exist up to a minute past expiration. This is acceptable - precise expiration would require more complex scheduling.

### Frontend Architecture

**React with Context API**: Used Context for authentication and theme state rather than Redux/Zustand. Less boilerplate for this application's complexity.

**Dark Mode**: Uses a `class` on the root element with Tailwind's dark mode. Preference is saved in localStorage so it persists across sessions.

**React Router**: Client-side routing for the SPA. All routes except API calls hit `index.html`, then React Router takes over.

**Copy Feedback**: The copy button shows a checkmark for 2 seconds after copying. Includes a fallback to `document.execCommand` for older browsers that don't support the Clipboard API.

### Security Measures

**Unique IDs**: Using nanoid with 12 characters gives us 62^12 possible combinations (about 3.2 trillion). Practically impossible to guess.

**No Public Listing**: There's no endpoint to list all uploads. You can only access content if you have the exact ID.

**CORS Protection**: Backend only accepts requests from the frontend's origin. Prevents other sites from calling the API.

**File Size Limits**: Multer enforces a 20MB limit. Prevents abuse and keeps storage manageable.

**Input Validation**: Zod schemas validate all inputs before processing. Type-safe and catches malformed requests.

**Delete Protection**: Only the owner (authenticated user who created it) can delete their uploads. Anonymous uploads can't be deleted manually by anyone - they must expire naturally.

### Why Text AND File Support

Some tools only do files (like WeTransfer) or only text (like Pastebin). Supporting both made sense because:

- Sometimes you just want to share a snippet without creating a file
- The URL structure is identical for both types
- Implementation complexity is minimal - just different storage paths
- Users don't need multiple tools

## Database Schema

SQLite database with two tables:

### users table
```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,  -- bcrypt hashed
  createdAt INTEGER NOT NULL
);
```

### uploads table
```sql
CREATE TABLE uploads (
  id TEXT PRIMARY KEY,  -- nanoid(12)
  type TEXT NOT NULL CHECK(type IN ('text', 'file')),
  textContent TEXT,
  filePath TEXT,
  fileName TEXT,
  mimeType TEXT,
  sizeBytes INTEGER,
  createdAt INTEGER NOT NULL,
  expiresAt INTEGER NOT NULL,
  password TEXT,  -- bcrypt hashed if protected
  viewCount INTEGER DEFAULT 0,
  maxViews INTEGER,
  isOneTime INTEGER DEFAULT 0,  -- 0 or 1 (boolean)
  userId TEXT  -- NULL for anonymous uploads
);

CREATE INDEX idx_expires ON uploads(expiresAt);
CREATE INDEX idx_user ON uploads(userId);
```

All timestamps are stored as Unix milliseconds (INTEGER).

## Assumptions and Limitations

### Assumptions
1. Users understand that content will expire and be deleted
2. Default 10-minute expiry is sufficient for most use cases
3. Users won't need authentication for basic functionality
## Assumptions and Limitations

### Assumptions Made During Development

1. **Default Expiry**: Set to 10 minutes because most quick sharing (like sending a file to a classmate or sharing code snippets) happens within that timeframe. Users can customize this if needed.

2. **File Size Limit**: 20MB is plenty for documents, images, and small videos, while preventing storage abuse. Hosting providers often have disk limits for free tiers.

3. **Anonymous Uploads Allowed**: Made uploads work without login because sometimes you just want to quickly share something. Requiring login for everything would be annoying.

4. **No Email Verification**: Kept registration simple - just username, email, password. In production you'd want email verification, but for this project it's unnecessary friction.

5. **Local File Storage**: Assumed single-server deployment. If scaling horizontally, would need NFS or migration to S3/cloud storage.

6. **Client-Side Time Selection**: Let users pick expiry in their local timezone. The backend converts to UTC for storage. Simpler than forcing UTC input.

### Known Limitations

1. **Single Server Architecture**: Everything runs on one instance. No load balancing, no distributed file storage. Fine for small-medium usage, not for viral scale.

2. **File Size Cap**: 20MB maximum. Large video files or high-res image collections won't work. This is enforced by Multer middleware.

3. **Text Length**: Capped at 100,000 characters. You could paste a short novel, but not War and Peace.

4. **No Edit Function**: Once uploaded, content is immutable. Want to change it? Delete and re-upload. Keeping it simple.

5. **Delete Restrictions**: Only authenticated uploads can be manually deleted, and only by the owner. Anonymous uploads must expire naturally. This prevents abuse - someone can't randomly delete other people's links.

6. **Password Strength**: No enforcement of password complexity for link protection. Users can set weak passwords if they want. For a file-sharing tool, this seemed like acceptable user freedom.

7. **View Count Accuracy**: View counting isn't perfect. If someone copies the file locally and shares it around, we can't track those views. The count only reflects API access.

8. **No Virus Scanning**: Uploaded files aren't scanned for malware. In production, you'd integrate ClamAV or a cloud scanning service.

9. **SQLite Concurrency**: SQLite handles concurrent reads well but serializes writes. Under heavy upload traffic, requests might queue. For this application's expected usage, it's fine.

10. **No Rate Limiting**: Anyone can spam uploads or requests. In production, add rate limiting middleware to prevent abuse.

11. **Storage Cleanup**: Expired files are deleted every 60 seconds. There's a small window where expired content might still be accessible. The tradeoff for simple implementation.

12. **No Analytics**: Can't see popular files, bandwidth usage, or user statistics. Would need logging/tracking implementation.

### What I'd Add With More Time

- **Email Notifications**: Alert users when their uploads are accessed or about to expire
- **Cloud Storage Integration**: S3 or similar for better scalability
- **QR Codes**: Generate QR codes for uploaded links - super handy for mobile sharing
- **Bulk Upload**: Select multiple files at once
- **Folders**: Organize uploads into folders in the dashboard
- **File Preview**: Show image/PDF previews inline instead of requiring download
- **Share Analytics**: Show owners how many times their links were accessed
- **Public Profiles**: Optional user pages showing someone's public uploads
- **API Keys**: Let developers integrate LinkVault into their apps
- **Rate Limiting**: Prevent spam and abuse
- **Admin Panel**: Moderation tools for reported content

## Project Structure

```
DL/
├── backend/
│   ├── src/
│   │   ├── index.js      # Express server and API routes
│   │   ├── db.js         # SQLite database setup and models
│   │   ├── auth.js       # JWT middleware
│   │   └── cleanup.js    # Background cleanup job
│   ├── uploads/          # File storage directory
│   ├── linkvault.db      # SQLite database file
│   ├── package.json
│   └── .gitignore
├── frontend/
│   ├── src/
│   │   ├── main.jsx      # React entry point
│   │   ├── App.jsx       # Main app with routes and contexts
│   │   ├── Logo.jsx      # Custom SVG logo
│   │   └── index.css     # Tailwind styles
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── postcss.config.js
├── ARCHITECTURE.md       # Data flow diagrams
├── README.md
└── .gitignore
```

## Error Handling

The API returns appropriate HTTP status codes with JSON error messages:

- **400 Bad Request**: Invalid input, validation failed, or missing required fields
- **401 Unauthorized**: Authentication required but not provided
- **403 Forbidden**: Invalid/expired link, wrong password, or insufficient permissions
- **404 Not Found**: Content doesn't exist
- **413 Payload Too Large**: File exceeds 20MB limit
- **500 Internal Server Error**: Unexpected server issues

Example error response:
```json
{
  "message": "Invalid or expired link"
}
```

## License

This project is for educational purposes.

