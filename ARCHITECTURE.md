# LinkVault - System Architecture & Data Flow Diagram

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         User Browser                            │
│                    (http://localhost:5173)                      │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            │ HTTP Requests
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Frontend (React + Vite)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │  Upload Page │  │  View Page   │  │  React Router        │  │
│  │  - Text      │  │  - Display   │  │  - Route: /          │  │
│  │  - File      │  │  - Download  │  │  - Route: /view/:id  │  │
│  │  - Expiry    │  │  - Copy      │  │                      │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            │ REST API Calls
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Backend (Express.js)                          │
│                   (http://localhost:3000)                        │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │                      API Routes                             │ │
│  │  • POST   /api/upload         - Upload text/file          │ │
│  │  • GET    /api/content/:id    - Get content metadata      │ │
│  │  • GET    /api/content/:id/download - Download file       │ │
│  │  • GET    /api/health         - Health check              │ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │                   Middleware Layer                          │ │
│  │  • CORS           - Cross-origin requests                 │ │
│  │  • Multer         - File upload handling                  │ │
│  │  • Zod            - Input validation                      │ │
│  │  • Error Handler  - Global error handling                 │ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │              Background Cleanup Job                         │ │
│  │  • Runs every 60 seconds                                   │ │
│  │  • Queries expired documents                               │ │
│  │  • Deletes files & database records                        │ │
│  └────────────────────────────────────────────────────────────┘ │
└──────────────┬───────────────────────────────┬──────────────────┘
               │                               │
               │                               │
               ▼                               ▼
┌──────────────────────────┐    ┌─────────────────────────────────┐
│   File System Storage    │    │      MongoDB Database           │
│   (./backend/uploads/)   │    │  (mongodb://localhost:27017)    │
│                          │    │                                 │
│  • Uploaded files        │    │  Collection: uploads            │
│  • Named with timestamp  │    │  ┌───────────────────────────┐ │
│  • Deleted when expired  │    │  │ id: String (unique)       │ │
│                          │    │  │ type: "text" | "file"     │ │
│                          │    │  │ textContent: String?      │ │
│                          │    │  │ filePath: String?         │ │
│                          │    │  │ fileName: String?         │ │
│                          │    │  │ mimeType: String?         │ │
│                          │    │  │ sizeBytes: Number?        │ │
│                          │    │  │ createdAt: Date           │ │
│                          │    │  │ expiresAt: Date (indexed) │ │
│                          │    │  └───────────────────────────┘ │
└──────────────────────────┘    └─────────────────────────────────┘
```

## Data Flow: Upload Process

```
┌──────┐                                                    ┌─────────┐
│ User │                                                    │ Browser │
└───┬──┘                                                    └────┬────┘
    │                                                            │
    │ 1. User enters text or selects file                       │
    │    + optional expiry datetime                             │
    │◄───────────────────────────────────────────────────────────┤
    │                                                            │
    │ 2. Click "Generate Link"                                  │
    ├───────────────────────────────────────────────────────────►│
    │                                                            │
    │                                                            │ 3. POST /api/upload
    │                                                            │    FormData {
    │                                                            │      text?: string,
    │                                                            │      file?: File,
    │                                                            │      expiresAt?: string
    │                                                            │    }
    │                                                            ├─────────────┐
    │                                                            │             │
    │                                                            │             ▼
    │                                                     ┌──────┴──────────────────┐
    │                                                     │   Express Backend       │
    │                                                     │                         │
    │                                                     │ 4. Validate with Zod    │
    │                                                     │    - Check text OR file │
    │                                                     │    - Not both           │
    │                                                     │                         │
    │                                                     │ 5. Generate unique ID   │
    │                                                     │    id = nanoid(12)      │
    │                                                     │                         │
    │                                                     │ 6. Calculate expiry     │
    │                                                     │    default: now + 10min │
    │                                                     │                         │
    │                                                     └──┬────────────┬─────────┘
    │                                                        │            │
    │                             ┌──────────────────────────┘            │
    │                             │ If FILE                               │ If TEXT
    │                             ▼                                       ▼
    │                  ┌──────────────────────┐              ┌───────────────────────┐
    │                  │ 7a. Multer saves to  │              │ 7b. Store text in     │
    │                  │     ./uploads/       │              │     MongoDB doc       │
    │                  │     timestamp_name   │              │                       │
    │                  └──────────┬───────────┘              └───────────┬───────────┘
    │                             │                                      │
    │                             └──────────────┬───────────────────────┘
    │                                            │
    │                                            ▼
    │                                 ┌────────────────────────┐
    │                                 │ 8. Save to MongoDB     │
    │                                 │    Upload.create({     │
    │                                 │      id,               │
    │                                 │      type,             │
    │                                 │      textContent,      │
    │                                 │      filePath,         │
    │                                 │      fileName,         │
    │                                 │      mimeType,         │
    │                                 │      sizeBytes,        │
    │                                 │      createdAt,        │
    │                                 │      expiresAt         │
    │                                 │    })                  │
    │                                 └────────────┬───────────┘
    │                                              │
    │                                              │ 9. Return response
    │                                              │    {
    │                                              │      id,
    │                                              │      url: "http://localhost:5173/view/{id}",
    │                                              │      expiresAt
    │             10. Display link                 │    }
    │◄─────────────────────────────────────────────┤
    │    "Link ready. Expires at: ..."             │
    │                                              │
    │ 11. User can copy link or open preview      │
    │◄─────────────────────────────────────────────┤
    │                                              │
```

## Data Flow: Content Retrieval Process

```
┌──────┐                                                    ┌─────────┐
│ User │                                                    │ Browser │
└───┬──┘                                                    └────┬────┘
    │                                                            │
    │ 1. User visits shared URL                                 │
    │    http://localhost:5173/view/{id}                        │
    ├───────────────────────────────────────────────────────────►│
    │                                                            │
    │                                                            │ 2. React Router
    │                                                            │    loads ContentPage
    │                                                            │
    │                                                            │ 3. GET /api/content/:id
    │                                                            ├─────────────┐
    │                                                            │             │
    │                                                            │             ▼
    │                                                     ┌──────┴──────────────────┐
    │                                                     │   Express Backend       │
    │                                                     │                         │
    │                                                     │ 4. Query MongoDB        │
    │                                                     │    Upload.findOne({id}) │
    │                                                     └──┬──────────────────────┘
    │                                                        │
    │                                                        ▼
    │                                              ┌─────────────────────┐
    │                                              │ 5. Check if exists  │
    │                                              │    and not expired  │
    │                                              └──┬────────────┬─────┘
    │                                                 │            │
    │                            ┌────────────────────┘            └───────────────┐
    │                            │ If EXPIRED                                      │ If VALID
    │                            ▼                                                 ▼
    │                 ┌──────────────────────┐                        ┌────────────────────┐
    │                 │ 6a. Delete file      │                        │ 6b. Return content │
    │                 │     from filesystem  │                        │     metadata       │
    │                 │ 6b. Delete from DB   │                        │     {id, type,     │
    │                 │ 6c. Return 403       │                        │      text/file     │
    │                 └──────────┬───────────┘                        │      info, ...}    │
    │                            │                                    └────────┬───────────┘
    │                            │                                             │
    │                            └──────────────┬──────────────────────────────┘
    │                                           │
    │ 7. Display content or error               │
    │◄──────────────────────────────────────────┤
    │    - Text: Show in textarea with copy     │
    │    - File: Show metadata + download btn   │
    │    - Error: "Invalid or expired link"     │
    │                                           │
    │ 8. If FILE, user clicks download          │
    ├───────────────────────────────────────────►│
    │                                           │ 9. GET /api/content/:id/download
    │                                           ├─────────────┐
    │                                           │             │
    │                                           │             ▼
    │                                    ┌──────┴──────────────────┐
    │                                    │   Express Backend       │
    │                                    │                         │
    │                                    │ 10. Verify not expired  │
    │                                    │ 11. res.download(path)  │
    │                                    └──┬──────────────────────┘
    │                                       │
    │ 12. Browser downloads file            │
    │◄──────────────────────────────────────┤
    │                                       │
```

## Background Cleanup Process

```
┌─────────────────────────────────────────────────────┐
│          Cleanup Job (runs every 60s)              │
│                                                     │
│  1. setInterval(() => {                            │
│       const now = new Date()                       │
│                                                     │
│  2.   Find expired documents                       │
│       Upload.find({ expiresAt: { $lte: now }})     │
│                                                     │
│  3.   For each expired item:                       │
│       ┌─────────────────────────────────┐          │
│       │ If type === "file"              │          │
│       │   → Delete file from filesystem │          │
│       └─────────────────────────────────┘          │
│                                                     │
│  4.   Delete from MongoDB                          │
│       Upload.deleteOne({ _id: item._id })          │
│                                                     │
│  5.   Log cleanup count                            │
│       console.log(`Cleaned up ${count} items`)     │
│                                                     │
│  }, 60000)                                         │
└─────────────────────────────────────────────────────┘
```

## Security Measures

```
┌─────────────────────────────────────────────────────┐
│                  Security Layer                     │
│                                                     │
│  1. CORS                                            │
│     • Only allows requests from frontend origin     │
│     • Blocks unauthorized domains                   │
│                                                     │
│  2. Unique ID Generation                            │
│     • nanoid(12) = 62^12 combinations               │
│     • Cryptographically secure random               │
│     • Hard to guess or brute force                  │
│                                                     │
│  3. File Upload Security                            │
│     • Filename sanitization (remove special chars)  │
│     • File size limit (20MB default)                │
│     • Timestamp prefix prevents collisions          │
│                                                     │
│  4. Access Control                                  │
│     • No public listing of uploads                  │
│     • Content only accessible via exact ID          │
│     • Automatic expiry enforced                     │
│                                                     │
│  5. Input Validation                                │
│     • Zod schema validation                         │
│     • Type checking (text XOR file)                 │
│     • Size limits enforced                          │
│                                                     │
│  6. Error Handling                                  │
│     • No information leakage in errors              │
│     • Generic messages for security                 │
│     • Proper HTTP status codes                      │
└─────────────────────────────────────────────────────┘
```

## Technology Stack Diagram

```
┌──────────────────────────────────────────────────────────────┐
│                        Frontend Stack                         │
│  ┌────────┐  ┌────────┐  ┌──────────┐  ┌────────────────┐   │
│  │ React  │  │  Vite  │  │  React   │  │   Tailwind     │   │
│  │  18.x  │  │  5.x   │  │  Router  │  │     CSS        │   │
│  │        │  │        │  │   6.x    │  │     3.x        │   │
│  └────────┘  └────────┘  └──────────┘  └────────────────┘   │
└──────────────────────────────────────────────────────────────┘
                             │
                             │ HTTP/REST
                             ▼
┌──────────────────────────────────────────────────────────────┐
│                        Backend Stack                          │
│  ┌─────────┐  ┌─────────┐  ┌────────┐  ┌────────┐           │
│  │ Node.js │  │ Express │  │ Multer │  │  Zod   │           │
│  │  16+    │  │   4.x   │  │  1.x   │  │  3.x   │           │
│  └─────────┘  └─────────┘  └────────┘  └────────┘           │
│                                                               │
│  ┌─────────┐  ┌──────────┐  ┌───────────┐                   │
│  │ nanoid  │  │   cors   │  │  dotenv   │                   │
│  │  5.x    │  │   2.x    │  │   16.x    │                   │
│  └─────────┘  └──────────┘  └───────────┘                   │
└──────────────────────────────────────────────────────────────┘
                             │
                             │ Mongoose ODM
                             ▼
┌──────────────────────────────────────────────────────────────┐
│                       Database Layer                          │
│  ┌──────────────────────────────────────────────────────┐    │
│  │                   MongoDB                             │    │
│  │  • Document-based NoSQL database                     │    │
│  │  • Collection: uploads                               │    │
│  │  • Indexes: id (unique), expiresAt                   │    │
│  │  • Automatic cleanup via background job              │    │
│  └──────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────┘
```
