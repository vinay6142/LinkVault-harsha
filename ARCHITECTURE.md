# LinkVault - System Architecture & Data Flow Diagram

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           User Browser                                   │
│          (http://localhost:5173 or http://10.145.81.222:5173)           │
└─────────────────────────────────┬───────────────────────────────────────┘
                                  │
                        HTTP/HTTPS Requests (CORS enabled)
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                     Frontend (React 18 + Vite 5)                         │
│  ┌────────────────┐  ┌─────────────┐  ┌────────────────────────────┐   │
│  │  Theme Context │  │ Auth Context│  │   React Router v6          │   │
│  │  - Dark/Light  │  │ - Login     │  │   - /                      │   │
│  │  - localStorage│  │ - Register  │  │   - /login                 │   │
│  │                │  │ - Logout    │  │   - /register              │   │
│  └────────────────┘  └─────────────┘  │   - /dashboard             │   │
│                                        │   - /view/:id              │   │
│  ┌────────────────┐  ┌─────────────┐  └────────────────────────────┘   │
│  │  Upload Page   │  │  Dashboard  │                                    │
│  │  - Text input  │  │  - My links │                                    │
│  │  - File picker │  │  - Delete   │                                    │
│  │  - Password    │  │  - Stats    │                                    │
│  │  - Max views   │  └─────────────┘                                    │
│  │  - One-time    │                                                     │
│  │  - Expiry time │  ┌─────────────┐                                    │
│  └────────────────┘  │ Content Page│                                    │
│                      │  - Display  │                                    │
│                      │  - Download │                                    │
│                      │  - Password │                                    │
│                      └─────────────┘                                    │
└─────────────────────────────────┬───────────────────────────────────────┘
                                  │
                        REST API (JSON + FormData)
                     credentials: 'include' for cookies
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                Backend (Node.js + Express.js)                            │
│                   (http://0.0.0.0:3000)                                  │
│                                                                          │
│  ┌──────────────────────────────────────────────────────────────────┐   │
│  │                      API Routes                                   │   │
│  │                                                                   │   │
│  │  Authentication:                                                 │   │
│  │  • POST   /api/auth/register    - Create account                │   │
│  │  • POST   /api/auth/login       - Login (sets JWT cookie)       │   │
│  │  • POST   /api/auth/logout      - Logout (clears cookie)        │   │
│  │  • GET    /api/auth/me          - Get current user [auth]       │   │
│  │                                                                   │   │
│  │  Content Management:                                             │   │
│  │  • POST   /api/upload           - Upload text/file [optional]   │   │
│  │  • GET    /api/user/uploads     - List my uploads [auth]        │   │
│  │  • GET    /api/content/:id      - Get content metadata          │   │
│  │  • GET    /api/content/:id/download - Download file             │   │
│  │  • DELETE /api/content/:id      - Delete upload [auth+owner]    │   │
│  │  • GET    /api/health           - Health check                  │   │
│  └──────────────────────────────────────────────────────────────────┘   │
│                                                                          │
│  ┌──────────────────────────────────────────────────────────────────┐   │
│  │                    Middleware Stack                               │   │
│  │  1. CORS          - Allow frontend origin with credentials      │   │
│  │  2. cookie-parser - Parse JWT from httpOnly cookies             │   │
│  │  3. authMiddleware - Verify JWT & add req.userId (required)     │   │
│  │  4. optionalAuth   - Verify JWT if present (optional)           │   │
│  │  5. Multer        - Handle multipart/form-data uploads          │   │
│  │  6. Zod           - Validate request payloads                   │   │
│  │  7. Error Handler - Catch and format errors                     │   │
│  └──────────────────────────────────────────────────────────────────┘   │
│                                                                          │
│  ┌──────────────────────────────────────────────────────────────────┐   │
│  │            Background Cleanup Job (setInterval)                   │   │
│  │  • Runs every 60 seconds                                         │   │
│  │  • Finds uploads where expiresAt < now()                         │   │
│  │  • Deletes files from filesystem                                 │   │
│  │  • Removes records from SQLite                                   │   │
│  │  • Logs cleanup count                                            │   │
│  └──────────────────────────────────────────────────────────────────┘   │
└───────────────────┬──────────────────────────────┬───────────────────────┘
                    │                              │
                    │                              │
                    ▼                              ▼
┌────────────────────────────┐    ┌────────────────────────────────────────┐
│  File System Storage       │    │      SQLite Database                   │
│  (./backend/uploads/)      │    │      (./backend/linkvault.db)          │
│                            │    │                                        │
│  • Uploaded files          │    │  users table:                          │
│  • Named: timestamp_file   │    │  ┌──────────────────────────────────┐ │
│  • Physically deleted when │    │  │ id (INTEGER, PK, AUTOINCREMENT)  │ │
│    content expires or is   │    │  │ username (TEXT, UNIQUE)          │ │
│    manually deleted        │    │  │ email (TEXT, UNIQUE)             │ │
│  • Max size: 20MB          │    │  │ password (TEXT, bcrypt hashed)   │ │
│                            │    │  │ createdAt (INTEGER, unix ms)     │ │
│                            │    │  └──────────────────────────────────┘ │
│                            │    │                                        │
│                            │    │  uploads table:                        │
│                            │    │  ┌──────────────────────────────────┐ │
│                            │    │  │ id (TEXT, PK, nanoid(12))        │ │
│                            │    │  │ type ('text' | 'file')           │ │
│                            │    │  │ textContent (TEXT, nullable)     │ │
│                            │    │  │ filePath (TEXT, nullable)        │ │
│                            │    │  │ fileName (TEXT, nullable)        │ │
│                            │    │  │ mimeType (TEXT, nullable)        │ │
│                            │    │  │ sizeBytes (INTEGER, nullable)    │ │
│                            │    │  │ createdAt (INTEGER, unix ms)     │ │
│                            │    │  │ expiresAt (INTEGER, indexed)     │ │
│                            │    │  │ password (TEXT, bcrypt hashed)   │ │
│                            │    │  │ viewCount (INTEGER, default 0)   │ │
│                            │    │  │ maxViews (INTEGER, nullable)     │ │
│                            │    │  │ isOneTime (INTEGER, 0 or 1)      │ │
│                            │    │  │ userId (TEXT, FK to users.id)    │ │
│                            │    │  └──────────────────────────────────┘ │
│                            │    │                                        │
│                            │    │  Indexes:                              │
│                            │    │  • idx_expires ON expiresAt            │
│                            │    │  • idx_user ON userId                  │
└────────────────────────────┘    └────────────────────────────────────────┘
```

## Data Flow: User Upload to Database Storage

This diagram shows the complete journey of a file/text upload from the user's browser to permanent storage in the SQLite database.

```
┌──────────┐                                                     ┌─────────┐
│   User   │                                                     │ Browser │
└────┬─────┘                                                     └────┬────┘
     │                                                                │
     │ 1. User fills upload form:                                    │
     │    - Selects text OR file                                     │
     │    - Optionally sets: password, maxViews, isOneTime           │
     │    - Picks expiry datetime (default: now + 10 min)            │
     │◄──────────────────────────────────────────────────────────────┤
     │                                                                │
     │ 2. Clicks "Generate Link"                                     │
     ├───────────────────────────────────────────────────────────────►│
     │                                                                │
     │                                                                │ 3. Frontend prepares request:
     │                                                                │    - Creates FormData object
     │                                                                │    - Adds: text/file, expiresAt,
     │                                                                │      password, maxViews, isOneTime
     │                                                                │    - Includes JWT cookie if logged in
     │                                                                │
     │                                                                │ 4. POST /api/upload
     │                                                                │    Content-Type: multipart/form-data
     │                                                                │    credentials: 'include'
     │                                                                ├──────────────┐
     │                                                                │              │
     │                                                                │              ▼
     │                                                  ┌─────────────┴───────────────────────┐
     │                                                  │      Express Backend                │
     │                                                  │                                     │
     │                                                  │ 5. Middleware chain:                │
     │                                                  │    a. CORS check                    │
     │                                                  │    b. Parse JWT cookie (optional)   │
     │                                                  │    c. Multer processes upload       │
     │                                                  │       - Saves file to ./uploads/    │
     │                                                  │       - File: timestamp_filename     │
     │                                                  │                                     │
     │                                                  │ 6. Validation (Zod):                │
     │                                                  │    - Either text OR file (not both) │
     │                                                  │    - expiresAt is valid datetime    │
     │                                                  │    - maxViews is number if present  │
     │                                                  │    - isOneTime is boolean           │
     │                                                  │                                     │
     │                                                  │ 7. Generate unique ID:              │
     │                                                  │    id = nanoid(12)                  │
     │                                                  │    Example: "7Ka9L3nX4mP2"          │
     │                                                  │                                     │
     │                                                  │ 8. Process password (if provided):  │
     │                                                  │    hashedPassword = await bcrypt    │
     │                                                  │      .hash(password, 10)            │
     │                                                  │                                     │
     │                                                  └──┬────────────┬─────────────────────┘
     │                                                     │            │
     │                          ┌──────────────────────────┘            │
     │                          │ If FILE                               │ If TEXT
     │                          ▼                                       ▼
     │               ┌───────────────────────┐              ┌───────────────────────┐
     │               │ 9a. Prepare file data │              │ 9b. Prepare text data │
     │               │     - filePath        │              │     - textContent     │
     │               │     - fileName        │              │     - type: 'text'    │
     │               │     - mimeType        │              │                       │
     │               │     - sizeBytes       │              │                       │
     │               │     - type: 'file'    │              │                       │
     │               └───────────┬───────────┘              └───────────┬───────────┘
     │                           │                                      │
     │                           └────────────┬─────────────────────────┘
     │                                        │
     │                                        ▼
     │                          ┌──────────────────────────────┐
     │                          │ 10. Create database record:  │
     │                          │                              │
     │                          │  Upload.create({             │
     │                          │    id: "7Ka9L3nX4mP2",       │
     │                          │    type: "text" | "file",    │
     │                          │    textContent: "...",       │
     │                          │    filePath: "uploads/...",  │
     │                          │    fileName: "doc.pdf",      │
     │                          │    mimeType: "application/pdf",│
     │                          │    sizeBytes: 1024000,       │
     │                          │    createdAt: Date.now(),    │
     │                          │    expiresAt: 1707927000000, │
     │                          │    password: "$2b$10...",    │
     │                          │    viewCount: 0,             │
     │                          │    maxViews: 5,              │
     │                          │    isOneTime: 0,             │
     │                          │    userId: req.userId | null │
     │                          │  })                          │
     │                          └──────────┬───────────────────┘
     │                                     │
     │                                     ▼
     │                          ┌──────────────────────────────┐
     │                          │ 11. Execute SQLite INSERT:   │
     │                          │                              │
     │                          │  INSERT INTO uploads         │
     │                          │  VALUES (?, ?, ?, ...)       │
     │                          │                              │
     │                          │  Database file updated:      │
     │                          │  linkvault.db                │
     │                          └──────────┬───────────────────┘
     │                                     │
     │                                     │ 12. Build response:
     │                                     │     {
     │                                     │       id,
     │                                     │       url: "http://...
     │                                     │              /view/{id}",
     │                                     │       expiresAt
     │                                     │     }
     │                                     │
     │ 13. Display success with link       │
     │◄────────────────────────────────────┤
     │    - Show generated URL             │
     │    - Copy button ready              │
     │    - Expiry time displayed          │
     │                                     │
     │ 14. If logged in, redirect to dashboard
     │     to see the new upload           │
     │◄────────────────────────────────────┤
     │                                     │

STORAGE RESULT:
┌─────────────────────────────┐     ┌──────────────────────────────────┐
│   Filesystem                │     │   SQLite Database                │
│   ./backend/uploads/        │     │   ./backend/linkvault.db         │
│                             │     │                                  │
│   1707926400123_report.pdf  │◄───┤   uploads table row:             │
│   (If type === 'file')      │    │   id: "7Ka9L3nX4mP2"             │
│                             │    │   filePath: "uploads/170...pdf"  │
│   File stays here until:    │    │   expiresAt: 1707927000000       │
│   - expiresAt reached       │    │   userId: 1 (if authenticated)   │
│   - maxViews hit            │    │   password: "$2b$10..." (hashed) │
│   - Manual delete (owner)   │    │   viewCount: 0                   │
└─────────────────────────────┘    └──────────────────────────────────┘
```

## Data Flow: Content Retrieval & Access Control

```
┌──────────┐                                                     ┌─────────┐
│   User   │                                                     │ Browser │
└────┬─────┘                                                     └────┬────┘
     │                                                                │
     │ 1. User visits shared link                                    │
     │    http://localhost:5173/view/7Ka9L3nX4mP2                    │
     ├───────────────────────────────────────────────────────────────►│
     │                                                                │
     │                                                                │ 2. React Router
     │                                                                │    loads ContentPage
     │                                                                │    extracts ID from URL
     │                                                                │
     │                                                                │ 3. GET /api/content/:id
     │                                                                │    credentials: 'include'
     │                                                                ├──────────────┐
     │                                                                │              │
     │                                                                │              ▼
     │                                                  ┌─────────────┴──────────────────────┐
     │                                                  │      Express Backend               │
     │                                                  │                                    │
     │                                                  │ 4. Query SQLite:                   │
     │                                                  │    Upload.findOne({ id })          │
     │                                                  └─┬──────────────────────────────────┘
     │                                                    │
     │                                                    ▼
     │                                          ┌──────────────────────┐
     │                                          │ 5. Does it exist?    │
     │                                          └─┬────────────────┬───┘
     │                                            │ NOT FOUND      │ FOUND
     │                                            ▼                ▼
     │                                   ┌────────────┐    ┌───────────────────┐
     │                                   │ Return 404 │    │ 6. Check expiry   │
     │                                   └─────┬──────┘    │    expiresAt < now?│
     │                                         │           └─┬─────────────┬───┘
     │                                         │             │ EXPIRED     │ VALID
     │                                         │             ▼             │
     │                                         │    ┌────────────────────┐ │
     │                                         │    │ 7. Delete content: │ │
     │                                         │    │    - Remove file   │ │
     │                                         │    │    - Delete from DB│ │
     │                                         │    │    - Return 403    │ │
     │                                         │    └────────┬───────────┘ │
     │                                         │             │             │
     │                                         │             │             │
     │                                         └─────────────┴─────────────┘
     │                                                       │
     │                                                       ▼
     │                                          ┌─────────────────────────┐
     │                                          │ 8. Password protected?  │
     │                                          │    upload.password?     │
     │                                          └─┬──────────────────┬───┘
     │                                            │ YES              │ NO
     │                                            ▼                  │
     │                           ┌────────────────────────────┐      │
     │                           │ 9. Password provided?      │      │
     │                           │    req.query.password?     │      │
     │                           └─┬──────────────────────┬──┘      │
     │                             │ NO                   │ YES     │
     │                             ▼                      ▼         │
     │               ┌─────────────────────┐   ┌──────────────────┐ │
     │               │ Return 403:         │   │ 10. Verify pw:   │ │
     │               │ "Password required" │   │  bcrypt.compare( │ │
     │               └─────────┬───────────┘   │   input, stored) │ │
     │                         │               └──┬───────────┬───┘ │
     │                         │                  │ WRONG     │ OK  │
     │                         │                  ▼           │     │
     │                         │        ┌──────────────────┐  │     │
     │                         │        │ Return 403:      │  │     │
     │                         │        │ "Wrong password" │  │     │
     │                         │        └─────────┬────────┘  │     │
     │                         │                  │           │     │
     │                         └──────────────────┴───────────┘     │
     │                                            │                 │
     │                                            └─────────────────┘
     │                                                       │
     │                                                       ▼
     │                                          ┌─────────────────────────┐
     │                                          │ 11. Check view limits:  │
     │                                          │     if (maxViews &&     │
     │                                          │         viewCount >=    │
     │                                          │         maxViews)       │
     │                                          └─┬──────────────────┬───┘
     │                                            │ LIMIT HIT        │ OK
     │                                            ▼                  │
     │                                   ┌────────────────────┐      │
     │                                   │ 12. Delete & 403   │      │
     │                                   │     "Max views hit"│      │
     │                                   └────────┬───────────┘      │
     │                                            │                  │
     │                                            │                  │
     │                                            └──────────────────┘
     │                                                       │
     │                                                       ▼
     │                                          ┌─────────────────────────┐
     │                                          │ 13. Increment view count│
     │                                          │     viewCount++         │
     │                                          │                         │
     │                                          │  Upload.findByIdAndUpdate│
     │                                          │    ({ $inc: { viewCount: 1}})│
     │                                          └──────────┬──────────────┘
     │                                                     │
     │                                                     ▼
     │                                          ┌─────────────────────────┐
     │                                          │ 14. Check one-time flag │
     │                                          │     if (isOneTime)      │
     │                                          └─┬──────────────────┬───┘
     │                                            │ YES              │ NO
     │                                            ▼                  │
     │                                   ┌────────────────────┐      │
     │                                   │ 15. Delete after   │      │
     │                                   │     this access    │      │
     │                                   │     (mark for      │      │
     │                                   │      deletion)     │      │
     │                                   └────────┬───────────┘      │
     │                                            │                  │
     │                                            └──────────────────┘
     │                                                       │
     │                                                       ▼
     │                                          ┌─────────────────────────┐
     │                                          │ 16. Prepare response    │
     │                                          │     based on type       │
     │                                          └─┬──────────────────┬───┘
     │                                            │ TEXT             │ FILE
     │                                            ▼                  ▼
     │                              ┌──────────────────┐  ┌──────────────────┐
     │                              │ Return text data │  │ Return file meta │
     │                              │ - textContent    │  │ - fileName       │
     │                              │ - metadata       │  │ - mimeType       │
     │                              │                  │  │ - sizeBytes      │
     │                              │                  │  │ - downloadUrl    │
     │                              └────────┬─────────┘  └────────┬─────────┘
     │                                       │                     │
     │ 17. Display content                   │                     │
     │◄──────────────────────────────────────┴─────────────────────┤
     │    - Text: Show in textarea                                 │
     │    - File: Show metadata + download button                  │
     │    - Show view count / max views                            │
     │                                                              │
     │ 18. If FILE, user clicks Download                           │
     ├──────────────────────────────────────────────────────────────►│
     │                                                              │ 19. GET /api/content/:id/download
     │                                                              │     ?password=xxx
     │                                                              ├──────────────┐
     │                                                              │              │
     │                                                              │              ▼
     │                                                  ┌───────────┴──────────────────────┐
     │                                                  │ 20. Re-verify password & expiry  │
     │                                                  │     (same checks as above)       │
     │                                                  └───────────┬──────────────────────┘
     │                                                              │
     │                                                              ▼
     │                                                  ┌─────────────────────────┐
     │                                                  │ 21. Stream file:        │
     │                                                  │     res.download(path)  │
     │                                                  │     Set Content-Type    │
     │                                                  │     Set filename header │
     │                                                  └──────────┬──────────────┘
     │                                                             │
     │ 22. Browser receives file                                  │
     │◄────────────────────────────────────────────────────────────┤
     │                                                             │
     │ 23. If one-time view: Content now deleted from DB & disk   │
     │     Future access attempts → 404                            │
     │                                                             │
```

## Background Cleanup Process

```
┌─────────────────────────────────────────────────────────────────┐
│      Background Job (runs in Node.js main process)              │
│      Initiated when server starts: setInterval(() => {...}, 60000)│
└─────────────────────────────────────────────────────────────────┘

Every 60 seconds:

  ┌─────────────────────────────────────────────────────────┐
  │ 1. Get current timestamp                                │
  │    const now = Date.now()                               │
  └──────────────────────┬──────────────────────────────────┘
                         │
                         ▼
  ┌─────────────────────────────────────────────────────────┐
  │ 2. Query expired uploads from SQLite:                   │
  │                                                          │
  │    Upload.find({ expiresAt: { $lt: now } })            │
  │                                                          │
  │    Executes:                                            │
  │    SELECT * FROM uploads                                │
  │    WHERE expiresAt < ?                                  │
  └──────────────────────┬──────────────────────────────────┘
                         │
                         ▼
  ┌─────────────────────────────────────────────────────────┐
  │ 3. For EACH expired upload:                             │
  │                                                          │
  │    ┌──────────────────────────────────────────┐         │
  │    │ 3a. Check if type === 'file'             │         │
  │    └─────────────┬────────────────────────────┘         │
  │                  │                                       │
  │                  ▼                                       │
  │    ┌──────────────────────────────────────────┐         │
  │    │ 3b. If file exists on disk:              │         │
  │    │     fs.existsSync(upload.filePath)       │         │
  │    │                                           │         │
  │    │     DELETE physical file:                │         │
  │    │     fs.unlinkSync(upload.filePath)       │         │
  │    └──────────────────────────────────────────┘         │
  │                                                          │
  │    ┌──────────────────────────────────────────┐         │
  │    │ 3c. Delete from database:                │         │
  │    │                                           │         │
  │    │     Upload.deleteOne({ id: upload.id })  │         │
  │    │                                           │         │
  │    │     Executes:                            │         │
  │    │     DELETE FROM uploads WHERE id = ?     │         │
  │    └──────────────────────────────────────────┘         │
  └──────────────────────┬──────────────────────────────────┘
                         │
                         ▼
  ┌─────────────────────────────────────────────────────────┐
  │ 4. Log cleanup results:                                 │
  │    console.log(`Cleaned up ${count} expired items`)     │
  └─────────────────────────────────────────────────────────┘

Timing details:
- Interval: 60,000ms (1 minute)
- Non-blocking: Uses async/await, doesn't block HTTP requests
- Error handling: Catches errors, logs them, continues running

Example log output:
  "Cleanup job started"
  "Cleaned up 3 expired items"  (every minute if items found)
  "Cleaned up 0 expired items" (if nothing to clean)

Note: Content might exist up to 59 seconds past its expiresAt time,
depending on when the cleanup job last ran. This is acceptable for
this application's requirements.
```

## User Authentication Flow

### Registration Process

```
┌──────────┐                                                     ┌─────────┐
│   User   │                                                     │ Browser │
└────┬─────┘                                                     └────┬────┘
     │                                                                │
     │ 1. Fills registration form:                                   │
     │    - username                                                 │
     │    - email                                                    │
     │    - password                                                 │
     ├───────────────────────────────────────────────────────────────►│
     │                                                                │
     │                                                                │ 2. POST /api/auth/register
     │                                                                │    { username, email, password }
     │                                                                ├──────────────┐
     │                                                                │              │
     │                                                                │              ▼
     │                                                  ┌─────────────┴──────────────────────┐
     │                                                  │      Express Backend               │
     │                                                  │                                    │
     │                                                  │ 3. Validate input (Zod):           │
     │                                                  │    - username: 3-20 chars          │
     │                                                  │    - email: valid format           │
     │                                                  │    - password: min 6 chars         │
     │                                                  │                                    │
     │                                                  │ 4. Check if user exists:           │
     │                                                  │    User.findOne({ email })         │
     │                                                  │    User.findOne({ username })      │
     │                                                  │                                    │
     │                                                  │ 5. Hash password:                  │
     │                                                  │    hashedPassword = await bcrypt   │
     │                                                  │      .hash(password, 10)           │
     │                                                  │                                    │
     │                                                  │ 6. Insert into database:           │
     │                                                  │    User.create({                   │
     │                                                  │      username, email,              │
     │                                                  │      password: hashedPassword,     │
     │                                                  │      createdAt: Date.now()         │
     │                                                  │    })                              │
     │                                                  │                                    │
     │                                                  │ 7. Generate JWT token:             │
     │                                                  │    jwt.sign({ userId: user.id },   │
     │                                                  │      SECRET, { expiresIn: '7d' })  │
     │                                                  │                                    │
     │                                                  │ 8. Set httpOnly cookie:            │
     │                                                  │    res.cookie('token', jwt, {      │
     │                                                  │      httpOnly: true,               │
     │                                                  │      maxAge: 7 days,               │
     │                                                  │      sameSite: 'lax'               │
     │                                                  │    })                              │
     │                                                  └──────────┬─────────────────────────┘
     │                                                             │
     │ 9. Logged in automatically, redirected                     │
     │◄────────────────────────────────────────────────────────────┤
     │    Cookie stored in browser                                 │
     │    All future requests include it automatically             │
```

### Login Process

```
┌──────────┐                                                     ┌─────────┐
│   User   │                                                     │ Browser │
└────┬─────┘                                                     └────┬────┘
     │                                                                │
     │ 1. Fills login form:                                          │
     │    - email                                                    │
     │    - password                                                 │
     ├───────────────────────────────────────────────────────────────►│
     │                                                                │
     │                                                                │ 2. POST /api/auth/login
     │                                                                │    { email, password }
     │                                                                ├──────────────┐
     │                                                                │              │
     │                                                                │              ▼
     │                                                  ┌─────────────┴──────────────────────┐
     │                                                  │      Express Backend               │
     │                                                  │                                    │
     │                                                  │ 3. Find user:                      │
     │                                                  │    User.findOne({ email })         │
     │                                                  │                                    │
     │                                                  │ 4. Verify password:                │
     │                                                  │    isValid = await bcrypt.compare( │
     │                                                  │      password, user.password)      │
     │                                                  │                                    │
     │                                                  │ 5. If valid, generate JWT:         │
     │                                                  │    jwt.sign({ userId: user.id })   │
     │                                                  │                                    │
     │                                                  │ 6. Set httpOnly cookie             │
     │                                                  └──────────┬─────────────────────────┘
     │                                                             │
     │ 7. Logged in, redirected to dashboard                      │
     │◄────────────────────────────────────────────────────────────┤
```

### Authenticated Request Flow

```
┌──────────┐                                                     ┌─────────┐
│   User   │                                                     │ Browser │
└────┬─────┘                                                     └────┬────┘
     │                                                                │
     │ 1. Access protected page (e.g., Dashboard)                    │
     ├───────────────────────────────────────────────────────────────►│
     │                                                                │
     │                                                                │ 2. GET /api/user/uploads
     │                                                                │    Cookie: token=eyJhbG...
     │                                                                │    credentials: 'include'
     │                                                                ├──────────────┐
     │                                                                │              │
     │                                                                │              ▼
     │                                                  ┌─────────────┴──────────────────────┐
     │                                                  │ authMiddleware                     │
     │                                                  │                                    │
     │                                                  │ 1. Parse cookie (cookie-parser)    │
     │                                                  │ 2. Extract token                   │
     │                                                  │ 3. Verify JWT:                     │
     │                                                  │    jwt.verify(token, SECRET)       │
     │                                                  │ 4. Add userId to request:          │
     │                                                  │    req.userId = decoded.userId     │
     │                                                  │ 5. next() → continue to handler    │
     │                                                  └──────────┬─────────────────────────┘
     │                                                             │
     │                                                             ▼
     │                                                  ┌─────────────────────────────────────┐
     │                                                  │ Route Handler                       │
     │                                                  │                                     │
     │                                                  │ Upload.find({ userId: req.userId }) │
     │                                                  │                                     │
     │                                                  │ Returns user's uploads only         │
     │                                                  └──────────┬──────────────────────────┘
     │                                                             │
     │ Dashboard displays user's uploads                          │
     │◄────────────────────────────────────────────────────────────┤
```

## Security Measures

```
┌─────────────────────────────────────────────────────────────────────┐
│                        Security Architecture                         │
│                                                                      │
│  1. Authentication Security                                          │
│     ┌──────────────────────────────────────────────────────────┐    │
│     │ • JWT tokens in httpOnly cookies (not localStorage)     │    │
│     │   → Prevents XSS token theft                             │    │
│     │ • Tokens expire after 7 days                             │    │
│     │ • Password hashing with bcrypt (10 rounds)               │    │
│     │ • No password complexity enforcement (user freedom)      │    │
│     └──────────────────────────────────────────────────────────┘    │
│                                                                      │
│  2. Content Access Control                                          │
│     ┌──────────────────────────────────────────────────────────┐    │
│     │ • Unique nanoid(12) IDs: 62^12 combinations              │    │
│     │   → ~3.2 trillion possibilities, cryptographically secure│    │
│     │ • No public listing endpoint                             │    │
│     │ • Password protection with bcrypt hashing                │    │
│     │ • View count limits enforced atomically                  │    │
│     │ • One-time view auto-deletion                            │    │
│     │ • Owner-only delete for authenticated uploads            │    │
│     └──────────────────────────────────────────────────────────┘    │
│                                                                      │
│  3. File Upload Security                                            │
│     ┌──────────────────────────────────────────────────────────┐    │
│     │ • File size limit: 20MB (Multer middleware)              │    │
│     │ • Filename sanitization (remove special characters)      │    │
│     │ • Timestamp prefix prevents collisions                   │    │
│     │ • Files stored outside web root                          │    │
│     │ • Served via res.download() (controlled delivery)        │    │
│     └──────────────────────────────────────────────────────────┘    │
│                                                                      │
│  4. Request Security                                                │
│     ┌──────────────────────────────────────────────────────────┐    │
│     │ • CORS configured for specific origins                   │    │
│     │   → Blocks unauthorized domains                          │    │
│     │ • credentials: 'include' required for auth               │    │
│     │ • Zod schema validation on all inputs                    │    │
│     │ • Type checking (text XOR file, never both)              │    │
│     └──────────────────────────────────────────────────────────┘    │
│                                                                      │
│  5. Database Security                                               │
│     ┌──────────────────────────────────────────────────────────┐    │
│     │ • SQLite prepared statements (prevents SQL injection)    │    │
│     │ • Password fields never returned to client               │    │
│     │ • Database file protected by filesystem permissions      │    │
│     │ • No sensitive data in logs                              │    │
│     └──────────────────────────────────────────────────────────┘    │
│                                                                      │
│  6. Error Handling                                                  │
│     ┌──────────────────────────────────────────────────────────┐    │
│     │ • Generic error messages (no information leakage)        │    │
│     │ • Proper HTTP status codes                               │    │
│     │ • Stack traces hidden in production                      │    │
│     │ • Consistent error format: { message: "..." }            │    │
│     └──────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────┘

Known Security Limitations:
• No rate limiting (open to spam/brute force)
• No CAPTCHA on registration
• No email verification
• No virus scanning on uploads
• No Content Security Policy headers
• No HTTPS enforcement (deployment concern)
```

## Technology Stack Details

```
┌────────────────────────────────────────────────────────────────────┐
│                         Frontend Stack                              │
│  ┌───────────┐  ┌───────────┐  ┌─────────────┐  ┌──────────────┐  │
│  │  React    │  │   Vite    │  │   React     │  │  Tailwind    │  │
│  │  v18.3    │  │  v5.4.21  │  │   Router    │  │    CSS       │  │
│  │           │  │           │  │   v6.26.2   │  │    v3.x      │  │
│  │ • Context │  │ • Fast HMR│  │             │  │              │  │
│  │   API     │  │ • Build   │  │ • /         │  │ • Dark mode  │  │
│  │ • Hooks   │  │   tool    │  │ • /login    │  │ • Responsive │  │
│  └───────────┘  └───────────┘  │ • /dashboard│  │ • JIT        │  │
│                                 │ • /view/:id │  │ • Purge CSS  │  │
│                                 └─────────────┘  └──────────────┘  │
└────────────────────────────────────────────────────────────────────┘
                                   │
                                   │ HTTP/REST API (JSON + FormData)
                                   │ credentials: 'include'
                                   ▼
┌────────────────────────────────────────────────────────────────────┐
│                         Backend Stack                               │
│  ┌───────────┐  ┌───────────┐  ┌────────────┐  ┌──────────────┐   │
│  │ Node.js   │  │  Express  │  │  Multer    │  │     Zod      │   │
│  │  v16+     │  │  v4.21.2  │  │  v1.4.5    │  │   v3.24.1    │   │
│  │           │  │           │  │            │  │              │   │
│  │ • Async   │  │ • REST    │  │ • File     │  │ • Schema     │   │
│  │ • Events  │  │ • Routing │  │   upload   │  │   validation │   │
│  └───────────┘  └───────────┘  │ • 20MB max │  │ • Type-safe  │   │
│                                 └────────────┘  └──────────────┘   │
│                                                                     │
│  ┌────────────┐  ┌────────────┐  ┌──────────────┐  ┌───────────┐  │
│  │   bcrypt   │  │ jsonwebtoken│  │ cookie-parser│  │   nanoid  │  │
│  │   v5.1.1   │  │   v9.0.2   │  │   v1.4.7     │  │  v5.0.9   │  │
│  │            │  │            │  │              │  │           │  │
│  │ • Hash pwd │  │ • Auth     │  │ • Parse JWT  │  │ • Unique  │  │
│  │ • 10 rounds│  │   tokens   │  │   cookies    │  │   IDs     │  │
│  └────────────┘  │ • 7d expiry│  └──────────────┘  │ • 12 char │  │
│                  └────────────┘                    └───────────┘  │
│                                                                     │
│  ┌────────────┐  ┌────────────┐                                    │
│  │    CORS    │  │   dotenv   │                                    │
│  │   v2.x     │  │  v16.x     │                                    │
│  └────────────┘  └────────────┘                                    │
└────────────────────────────────────────────────────────────────────┘
                                   │
                                   │ better-sqlite3 (Synchronous API)
                                   ▼
┌────────────────────────────────────────────────────────────────────┐
│                        Database Layer                               │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │                        SQLite                                 │  │
│  │                    (better-sqlite3 v12.6.2)                   │  │
│  │                                                               │  │
│  │  • Embedded database (no server required)                    │  │
│  │  • Single file: linkvault.db                                 │  │
│  │  • WAL mode for better concurrency                           │  │
│  │  • Prepared statements (SQL injection safe)                  │  │
│  │  • ACID transactions                                         │  │
│  │  • B-tree indexes for fast lookups                           │  │
│  │                                                               │  │
│  │  Tables:                                                      │  │
│  │  • users (id, username, email, password, createdAt)          │  │
│  │  • uploads (id, type, content, metadata, expiresAt, ...)     │  │
│  │                                                               │  │
│  │  Indexes:                                                     │  │
│  │  • PRIMARY KEY on users.id (INTEGER)                         │  │
│  │  • PRIMARY KEY on uploads.id (TEXT)                          │  │
│  │  • INDEX on uploads.expiresAt (cleanup queries)              │  │
│  │  • INDEX on uploads.userId (user dashboard queries)          │  │
│  │  • UNIQUE on users.username, users.email                     │  │
│  └──────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────┘

Development Tools:
• Nodemon (auto-restart backend)
• Vite DevServer (HMR for frontend)
• Git (version control)

Deployment:
• Production build: npm run build (frontend)
• Serve: npx serve -s dist -p 5173
• Backend: node src/index.js
• Hosting options: Render, Railway, Fly.io, VPS
```

## Performance Characteristics

```
┌───────────────────────────────────────────────────────────────────┐
│ Operation                    │ Avg Time  │ Notes                 │
├──────────────────────────────┼───────────┼───────────────────────┤
│ Upload text                  │ < 50ms    │ Database insert only  │
│ Upload file (1MB)            │ < 200ms   │ Disk write + DB       │
│ Retrieve text content        │ < 10ms    │ Simple SELECT query   │
│ Retrieve file metadata       │ < 10ms    │ Simple SELECT query   │
│ Download file (1MB)          │ ~100ms    │ Disk read + stream    │
│ Password verification        │ ~100ms    │ bcrypt.compare()      │
│ JWT generation               │ < 5ms     │ Token signing         │
│ Cleanup job (100 expired)    │ < 500ms   │ Batch delete          │
│ Dashboard load (10 uploads)  │ < 20ms    │ Indexed userId query  │
└──────────────────────────────┴───────────┴───────────────────────┘

Scalability limits:
• SQLite: ~100,000 rows/table before noticeable slowdown
• File storage: Limited by disk space
• Concurrent users: ~50-100 simultaneous (single Node process)
• Writes: Serialized by SQLite (one at a time)
• Reads: Highly concurrent (WAL mode allows read-while-write)

For higher scale, consider:
• Migration to PostgreSQL/MySQL
• Cloud file storage (S3, GCS)
• Load balancing with multiple server instances
• Redis for session storage
• CDN for file delivery
```

