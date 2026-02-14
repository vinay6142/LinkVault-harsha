# LinkVault

A secure file and text sharing application that allows users to upload content and share it via unique, expiring links.

## Features

- Upload plain text or files
- Generate unique, shareable links
- Automatic content expiration (default: 10 minutes)
- Custom expiry time support
- Secure access control - content only accessible via the link
- Background cleanup job for expired content
- Clean and modern UI with Tailwind CSS

## Tech Stack

### Frontend
- React 18
- Vite
- React Router DOM
- Tailwind CSS

### Backend
- Node.js
- Express.js
- MongoDB (with Mongoose)
- Multer (file uploads)
- Zod (validation)
- nanoid (unique ID generation)

## Prerequisites

- Node.js (v16 or higher)
- MongoDB (running locally on port 27017 or use MongoDB Atlas)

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

Create a `.env` file in the backend directory:

```env
PORT=3000
FRONTEND_BASE_URL=http://localhost:5173
MONGODB_URI=mongodb://localhost:27017/linkvault
MAX_FILE_BYTES=20971520
```

Start MongoDB (if running locally):
```bash
# On macOS with Homebrew
brew services start mongodb-community

# Or run manually
mongod --dbpath /path/to/your/data/directory
```

Start the backend server:
```bash
npm run dev
```

### 3. Frontend Setup

```bash
cd frontend
npm install
```

Create a `.env` file in the frontend directory (optional):

```env
VITE_API_BASE=http://localhost:3000
```

Start the frontend development server:
```bash
npm run dev
```

The application will be available at `http://localhost:5173`

## API Overview

### Endpoints

#### `GET /api/health`
Health check endpoint

**Response:**
```json
{
  "status": "ok"
}
```

#### `POST /api/upload`
Upload text or file

**Request:**
- Method: `POST`
- Content-Type: `multipart/form-data`
- Body:
  - `text` (optional): Text content to share
  - `file` (optional): File to upload
  - `expiresAt` (optional): ISO 8601 datetime string

**Response:**
```json
{
  "id": "abc123xyz",
  "url": "http://localhost:5173/view/abc123xyz",
  "expiresAt": "2026-02-13T10:30:00.000Z"
}
```

#### `GET /api/content/:id`
Retrieve content metadata

**Response (text):**
```json
{
  "id": "abc123xyz",
  "type": "text",
  "text": "Hello, World!",
  "createdAt": "2026-02-13T10:20:00.000Z",
  "expiresAt": "2026-02-13T10:30:00.000Z"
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
  "downloadUrl": "/api/content/abc123xyz/download"
}
```

#### `GET /api/content/:id/download`
Download uploaded file

**Response:** File download

## Design Decisions

### Database Choice: MongoDB
- **Flexibility**: NoSQL schema allows easy modifications and additions
- **Scalability**: Better horizontal scaling for future growth
- **Document Model**: Natural fit for storing varied upload metadata
- **TTL Indexes**: Built-in support for automatic document expiration
- **Performance**: Fast queries with proper indexing on `id` and `expiresAt`

### Security
- Unique IDs generated using nanoid (12 characters, cryptographically secure)
- No public listing or browsing of uploads
- Content only accessible via exact link
- CORS configured to allow only frontend origin
- File size limits enforced (20MB default)
- Input validation using Zod schema

### File Storage
- Files stored locally in `backend/uploads/` directory
- Filenames sanitized to prevent directory traversal attacks
- Timestamps added to prevent filename collisions
- Physical files deleted when content expires

### Cleanup Mechanism
- Background job runs every 60 seconds
- Queries MongoDB for expired documents
- Deletes associated files from filesystem
- Removes database records
- Asynchronous operation doesn't block request handling

### Frontend Architecture
- Single-page application with React Router
- Component-based design for reusability
- Responsive layout using Tailwind CSS
- Client-side validation before API calls
- Error handling with user-friendly messages

## Database Schema

```javascript
{
  id: String (unique, indexed),
  type: String (enum: ["text", "file"]),
  textContent: String (nullable),
  filePath: String (nullable),
  fileName: String (nullable),
  mimeType: String (nullable),
  sizeBytes: Number (nullable),
  createdAt: Date,
  expiresAt: Date (indexed)
}
```

## Assumptions and Limitations

### Assumptions
1. Users understand that content will expire and be deleted
2. Default 10-minute expiry is sufficient for most use cases
3. Users won't need authentication for basic functionality
4. Single file/text per upload is acceptable
5. MongoDB is running and accessible

### Limitations
1. **File Storage**: Files stored on local filesystem (not cloud storage)
2. **File Size**: Maximum 20MB per file (configurable via environment variable)
3. **Text Size**: Maximum 100,000 characters
4. **No Authentication**: Anyone with the link can access content
5. **No Edit Capability**: Once uploaded, content cannot be modified
6. **No Manual Delete**: Users cannot manually delete their uploads (expires automatically)
7. **Single Server**: No load balancing or distributed storage
8. **MongoDB Required**: Requires MongoDB installation/access

### Future Enhancements (Optional Features)
- Password-protected links
- One-time view links
- Maximum view/download count
- Manual delete option
- User authentication and accounts
- Cloud storage integration (AWS S3, Firebase Storage)
- File type restrictions and validation
- Virus scanning for uploaded files
- Analytics and usage statistics
- Email notifications when content is accessed

## Project Structure

```
DL/
├── backend/
│   ├── src/
│   │   ├── index.js      # Express server and routes
│   │   ├── db.js         # MongoDB schema and connection
│   │   └── cleanup.js    # Expired content cleanup job
│   ├── uploads/          # File storage directory
│   ├── package.json
│   ├── .env.example
│   └── .gitignore
├── frontend/
│   ├── src/
│   │   ├── main.jsx      # React entry point
│   │   ├── App.jsx       # Main app with routes
│   │   └── index.css     # Tailwind styles
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── postcss.config.js
└── README.md
```

## Development

### Backend Development
```bash
cd backend
npm run dev
```

### Frontend Development
```bash
cd frontend
npm run dev
```

### Build for Production

Frontend:
```bash
cd frontend
npm run build
```

Backend:
```bash
cd backend
npm start
```

## Error Handling

- **400 Bad Request**: Invalid input or payload
- **403 Forbidden**: Invalid or expired link
- **413 Payload Too Large**: File exceeds size limit
- **500 Internal Server Error**: Server-side errors

All errors return JSON with a `message` field explaining the issue.

## License

This project is for educational purposes.
