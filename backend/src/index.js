const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const multer = require("multer");
const { nanoid } = require("nanoid");
const dotenv = require("dotenv");
const { z } = require("zod");
const bcrypt = require("bcrypt");
const { connectDB, User, Upload } = require("./db");
const { startCleanupJob } = require("./cleanup");
const { generateToken, authMiddleware, optionalAuth } = require("./auth");

dotenv.config();

const app = express();
const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;
const FRONTEND_BASE_URL = process.env.FRONTEND_BASE_URL || "http://localhost:5173";
const MAX_FILE_BYTES = process.env.MAX_FILE_BYTES
  ? Number(process.env.MAX_FILE_BYTES)
  : 20 * 1024 * 1024;

const uploadsDir = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    cb(null, `${Date.now()}_${safeName}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_BYTES }
});

app.use(cors({ 
  origin: function(origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173'];
    
    // Allow any origin from the local network (10.x.x.x)
    if (origin.startsWith('http://10.') || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true 
}));
app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));

const uploadSchema = z.object({
  text: z.string().trim().min(1).max(100000).optional(),
  expiresAt: z.string().optional(),
  password: z.string().min(1).max(100).optional(),
  maxViews: z.string().optional(),
  isOneTime: z.string().optional()
});

const buildExpiry = (expiresAtRaw) => {
  if (!expiresAtRaw) {
    return new Date(Date.now() + 10 * 60 * 1000);
  }
  
  // Handle datetime-local format (YYYY-MM-DDTHH:MM or YYYY-MM-DDTHH:MM:SS)
  // These are treated as local time, so we append 'Z' to force UTC interpretation
  // OR we can just use new Date() which will parse it as local time
  const date = new Date(expiresAtRaw);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  
  // Allow expiry times up to 30 seconds in the past to handle timezone/clock skew
  if (date.getTime() < (Date.now() - 30000)) {
    return null;
  }
  
  return date;
};

const isExpired = (expiresAt) => new Date(expiresAt).getTime() <= Date.now();

const sanitizeRecord = (record) => {
  if (!record) return null;
  return {
    id: record.id,
    type: record.type,
    text: record.type === "text" ? record.textContent : null,
    fileName: record.fileName,
    mimeType: record.mimeType,
    sizeBytes: record.sizeBytes,
    createdAt: record.createdAt.toISOString(),
    expiresAt: record.expiresAt.toISOString(),
    downloadUrl: record.type === "file" ? `/api/content/${record.id}/download` : null
  };
};

// Auth routes
app.post("/api/auth/register", async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: "All fields are required." });
    }

    if (username.length < 3 || username.length > 30) {
      return res.status(400).json({ message: "Username must be 3-30 characters." });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters." });
    }

    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      return res.status(400).json({ message: "Username or email already exists." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      username,
      email,
      password: hashedPassword,
    });

    const token = generateToken(user.id);
    console.log("=== REGISTER: Setting cookie for user", user.id);
    res.cookie("token", token, {
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      sameSite: "strict",
      path: "/"
    });

    console.log("=== REGISTER: Cookie set, sending response");

    return res.status(201).json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
      },
      token,
    });
  } catch (error) {
    console.error("Register error:", error);
    return res.status(500).json({ message: "Registration failed." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: "Username and password required." });
    }

    const user = await User.findOne({ username });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials." });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ message: "Invalid credentials." });
    }

    const token = generateToken(user.id);
    console.log("=== LOGIN: Setting cookie for user", user.id);
    res.cookie("token", token, {
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: "strict",
      path: "/"
    });

    console.log("=== LOGIN: Cookie set, sending response");

    return res.status(200).json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email
      },
      token
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Login failed." });
  }
});

app.post("/api/auth/logout", (req, res) => {
  res.clearCookie("token");
  return res.status(200).json({ message: "Logged out successfully." });
});

app.get("/api/auth/me", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }
    return res.status(200).json({ 
      user: {
        id: user.id,
        username: user.username,
        email: user.email
      }
    });
  } catch (error) {
    console.error("Get user error:", error);
    return res.status(500).json({ message: "Failed to get user." });
  }
});

app.get("/api/user/uploads", authMiddleware, async (req, res) => {
  try {
    console.log("Fetching uploads for user:", req.userId);
    // Query with a string to match the TEXT column type
    const uploads = await Upload.find({ userId: String(req.userId) });
    
    // Remove sensitive fields and add hasPassword
    const sanitizedUploads = uploads.map(u => {
      const { textContent, filePath, password, ...rest } = u;
      return {
        ...rest,
        id: u.id, // ensure id is present
        hasPassword: !!password
      };
    });
    
    console.log("Found uploads:", sanitizedUploads.length);
    return res.status(200).json({ uploads: sanitizedUploads });
  } catch (error) {
    console.error("Get uploads error:", error);
    return res.status(500).json({ message: "Failed to get uploads." });
  }
});

app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

app.post("/api/upload", optionalAuth, upload.single("file"), async (req, res) => {
  console.log("=== UPLOAD REQUEST ===");
  console.log("req.userId:", req.userId);
  console.log("cookies:", req.cookies);
  console.log("Authorization header:", req.headers.authorization);
  
  const parsed = uploadSchema.safeParse({
    text: req.body?.text,
    expiresAt: req.body?.expiresAt,
    password: req.body?.password,
    maxViews: req.body?.maxViews,
    isOneTime: req.body?.isOneTime
  });

  if (!parsed.success) {
    return res.status(400).json({ message: "Invalid input." });
  }

  const hasText = Boolean(parsed.data.text);
  const hasFile = Boolean(req.file);

  if (hasText && hasFile) {
    return res.status(400).json({ message: "Upload either text or file, not both." });
  }

  if (!hasText && !hasFile) {
    return res.status(400).json({ message: "Provide text or a file." });
  }

  const expiresAt = buildExpiry(parsed.data.expiresAt);
  if (!expiresAt) {
    return res.status(400).json({ message: "Invalid expiry datetime." });
  }

  const id = nanoid(12);
  const createdAt = new Date();

  try {
    const uploadData = {
      id,
      type: hasText ? "text" : "file",
      createdAt,
      expiresAt,
      viewCount: 0
    };

    // Associate with user if logged in
    if (req.userId) {
      uploadData.userId = String(req.userId); // Store as string to match TEXT column
      console.log("Upload associated with user:", req.userId);
    }

    // Handle password protection
    if (parsed.data.password) {
      const hashedPassword = await bcrypt.hash(parsed.data.password, 10);
      uploadData.password = hashedPassword;
    }

    // Handle max views
    if (parsed.data.maxViews) {
      const maxViews = parseInt(parsed.data.maxViews);
      if (!isNaN(maxViews) && maxViews > 0) {
        uploadData.maxViews = maxViews;
      }
    }

    // Handle one-time view
    if (parsed.data.isOneTime === "true") {
      uploadData.isOneTime = true;
      uploadData.maxViews = 1;
    }

    if (hasText) {
      uploadData.textContent = parsed.data.text;
    } else {
      uploadData.filePath = req.file.path;
      uploadData.fileName = req.file.originalname;
      uploadData.mimeType = req.file.mimetype;
      uploadData.sizeBytes = req.file.size;
    }

    console.log("Creating upload with data:", uploadData);
    const createdUpload = await Upload.create(uploadData);
    console.log("Upload created successfully:", createdUpload.id);

    const url = `${FRONTEND_BASE_URL}/view/${id}`;
    return res.status(201).json({ id, url, expiresAt: expiresAt.toISOString() });
  } catch (error) {
    console.error("Upload error:", error);
    console.error("Error details:", error.message);
    console.error("Error stack:", error.stack);
    return res.status(500).json({ message: "Failed to save upload." });
  }
});

app.get("/api/content/:id", async (req, res) => {
  const { id } = req.params;
  const { password } = req.query;
  
  try {
    const record = await Upload.findOne({ id });

    if (!record) {
      return res.status(403).json({ message: "Invalid or expired link." });
    }

    if (isExpired(record.expiresAt)) {
      if (record.type === "file" && record.filePath) {
        try {
          fs.unlinkSync(record.filePath);
        } catch (_) {
          // ignore
        }
      }
      await Upload.deleteOne({ id: record.id });
      return res.status(403).json({ message: "Invalid or expired link." });
    }

    // Check if password is required
    if (record.password) {
      if (!password) {
        return res.status(401).json({ 
          message: "Password required.",
          requiresPassword: true 
        });
      }
      
      const isValidPassword = await bcrypt.compare(password, record.password);
      if (!isValidPassword) {
        return res.status(401).json({ 
          message: "Incorrect password.",
          requiresPassword: true 
        });
      }
    }

    // Check max views BEFORE incrementing
    if (record.maxViews && record.viewCount >= record.maxViews) {
      if (record.type === "file" && record.filePath) {
        try {
          fs.unlinkSync(record.filePath);
        } catch (_) {
          // ignore
        }
      }
      await Upload.deleteOne({ id: record.id });
      return res.status(403).json({ message: "View limit reached." });
    }

    // Increment view count only after all checks pass
    await Upload.findByIdAndUpdate(record.id, { $inc: { viewCount: 1 } });

    // Check if should delete after this view (using the OLD viewCount + 1)
    const newViewCount = record.viewCount + 1;
    if (record.isOneTime || (record.maxViews && newViewCount >= record.maxViews)) {
      setTimeout(async () => {
        if (record.type === "file" && record.filePath) {
          try {
            fs.unlinkSync(record.filePath);
          } catch (_) {
            // ignore
          }
        }
        await Upload.deleteOne({ id: record.id });
      }, 10000); // Delete after 10 seconds to allow download/viewing
    }

    return res.status(200).json(sanitizeRecord(record));
  } catch (error) {
    console.error("Content retrieval error:", error);
    return res.status(500).json({ message: "Failed to retrieve content." });
  }
});

app.delete("/api/content/:id", authMiddleware, async (req, res) => {
  const { id } = req.params;
  
  try {
    const record = await Upload.findOne({ id });

    if (!record) {
      return res.status(404).json({ message: "Content not found." });
    }

    // Anonymous uploads have no userId and can't be manually deleted
    if (!record.userId) {
        return res.status(403).json({ message: "Anonymous content cannot be manually deleted." });
    }

    // Authenticated uploads can only be deleted by their owner
    if (String(record.userId) !== String(req.userId)) {
      return res.status(403).json({ message: "You don't have permission to delete this." });
    }

    if (record.type === "file" && record.filePath) {
      try {
        fs.unlinkSync(record.filePath);
      } catch (_) {
        // ignore
      }
    }

    await Upload.deleteOne({ id: record.id });
    return res.status(200).json({ message: "Content deleted successfully." });
  } catch (error) {
    console.error("Delete error:", error);
    return res.status(500).json({ message: "Failed to delete content." });
  }
});

app.get("/api/content/:id/download", async (req, res) => {
  const { id } = req.params;
  
  try {
    const record = await Upload.findOne({ id });

    if (!record || record.type !== "file") {
      return res.status(403).json({ message: "Invalid or expired link." });
    }

    if (isExpired(record.expiresAt)) {
      if (record.filePath) {
        try {
          fs.unlinkSync(record.filePath);
        } catch (_) {
          // ignore
        }
      }
      await Upload.deleteOne({ id: record.id });
      return res.status(403).json({ message: "Invalid or expired link." });
    }

    return res.download(record.filePath, record.fileName);
  } catch (error) {
    console.error("Download error:", error);
    return res.status(500).json({ message: "Failed to download file." });
  }
});

app.use((err, req, res, next) => {
  if (err && err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ message: "File too large." });
  }
  return res.status(500).json({ message: "Server error." });
});

const startServer = async () => {
  await connectDB();
  startCleanupJob();
  
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LinkVault backend running on port ${PORT}`);
    console.log(`Local: http://localhost:${PORT}`);
    console.log(`Network: http://10.145.81.222:${PORT}`);
  });
};

startServer().catch(err => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
