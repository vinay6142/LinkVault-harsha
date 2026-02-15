const Database = require("better-sqlite3");
const path = require("path");

// Initialize SQLite database
const dbPath = process.env.DB_PATH || path.join(__dirname, "..", "linkvault.db");
const db = new Database(dbPath);

// Enable WAL mode for better concurrent access
db.pragma("journal_mode = WAL");

// Create tables
const initDB = () => {
  // Users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      createdAt INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000)
    )
  `);

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
  `);

  // Uploads table
  db.exec(`
    CREATE TABLE IF NOT EXISTS uploads (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL CHECK(type IN ('text', 'file')),
      textContent TEXT,
      filePath TEXT,
      fileName TEXT,
      mimeType TEXT,
      sizeBytes INTEGER,
      createdAt INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
      expiresAt INTEGER NOT NULL,
      password TEXT,
      viewCount INTEGER DEFAULT 0,
      maxViews INTEGER,
      isOneTime INTEGER DEFAULT 0,
      userId TEXT
    )
  `);

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_uploads_expiresAt ON uploads(expiresAt);
    CREATE INDEX IF NOT EXISTS idx_uploads_userId ON uploads(userId);
  `);

  console.log("SQLite database initialized successfully");
};

// User model
const User = {
  async create({ username, email, password }) {
    const stmt = db.prepare(`
      INSERT INTO users (username, email, password)
      VALUES (?, ?, ?)
    `);
    
    try {
      const result = stmt.run(username.trim(), email.trim().toLowerCase(), password);
      return this.findById(result.lastInsertRowid);
    } catch (error) {
      if (error.code === "SQLITE_CONSTRAINT") {
        throw new Error("Username or email already exists");
      }
      throw error;
    }
  },

  async findOne(query) {
    let stmt;
    let result;
    
    if (query.username) {
      stmt = db.prepare("SELECT * FROM users WHERE username = ?");
      result = stmt.get(query.username);
    } else if (query.email) {
      stmt = db.prepare("SELECT * FROM users WHERE email = ?");
      result = stmt.get(query.email.toLowerCase());
    } else if (query._id) {
      stmt = db.prepare("SELECT * FROM users WHERE id = ?");
      result = stmt.get(query._id);
    } else if (query.$or) {
      const email = query.$or[0]?.email;
      const username = query.$or[1]?.username;
      stmt = db.prepare("SELECT * FROM users WHERE email = ? OR username = ?");
      result = stmt.get(email?.toLowerCase() || '', username || '');
    }
    
    if (!result) return null;
    
    return {
      _id: result.id.toString(),
      id: result.id,
      username: result.username,
      email: result.email,
      password: result.password,
      createdAt: new Date(result.createdAt)
    };
  },

  async findById(id) {
    const stmt = db.prepare("SELECT * FROM users WHERE id = ?");
    const result = stmt.get(id);
    
    if (!result) return null;
    
    return {
      _id: result.id.toString(),
      id: result.id,
      username: result.username,
      email: result.email,
      password: result.password,
      createdAt: new Date(result.createdAt)
    };
  }
};

// Upload model
const Upload = {
  findOne: (query) => {
    let stmt;
    let result;
    
    if (query.id) {
      stmt = db.prepare("SELECT * FROM uploads WHERE id = ?");
      result = stmt.get(query.id);
    }
    
    if (!result) return null;
    
    return Upload._toObject(result);
  },

  find: (query) => {
    if (query.userId) {
      const rows = db.prepare("SELECT * FROM uploads WHERE userId = ? ORDER BY createdAt DESC").all(query.userId);
      return rows.map(row => Upload._toObject(row));
    }
    // Find uploads that are expired
    if (query.expiresAt && query.expiresAt.$lte) {
        const rows = db.prepare("SELECT * FROM uploads WHERE expiresAt <= ?").all(query.expiresAt.$lte);
        return rows.map(row => Upload._toObject(row));
    }
    if (query.expiresAt && query.expiresAt.$lt) {
        const rows = db.prepare("SELECT * FROM uploads WHERE expiresAt < ?").all(query.expiresAt.$lt);
        return rows.map(row => Upload._toObject(row));
    }
    return [];
  },
  create: (data) => {
    const {
      id, type, createdAt, expiresAt, viewCount, userId, password, 
      maxViews, isOneTime, textContent, filePath, fileName, mimeType, sizeBytes
    } = data;
    
    const stmt = db.prepare(`
      INSERT INTO uploads (
        id, type, createdAt, expiresAt, viewCount, userId, password, maxViews, 
        isOneTime, textContent, filePath, fileName, mimeType, sizeBytes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id, type, createdAt.toISOString(), expiresAt.toISOString(), viewCount, 
      userId || null, password || null, maxViews || null, isOneTime ? 1 : 0, 
      textContent || null, filePath || null, fileName || null, mimeType || null, sizeBytes || null
    );
    return { ...data }; // Return the original data as confirmation
  },
  deleteOne: (query) => {
      if (query.id) {
      const stmt = db.prepare("DELETE FROM uploads WHERE id = ?");
      stmt.run(query.id);
    }
  },
  findByIdAndUpdate: (id, update) => {
    if (update.$inc && update.$inc.viewCount) {
      const stmt = db.prepare("UPDATE uploads SET viewCount = viewCount + ? WHERE id = ?");
      stmt.run(update.$inc.viewCount, id);
    }
  },
  deleteMany: (query) => {
    if (query.expiresAt && query.expiresAt.$lt) {
      const stmt = db.prepare("DELETE FROM uploads WHERE expiresAt < ?");
      const result = stmt.run(query.expiresAt.$lt.getTime());
      return { deletedCount: result.changes };
    }
    return { deletedCount: 0 };
  },
  _toObject(row) {
    return {
      id: row.id,
      type: row.type,
      textContent: row.textContent,
      filePath: row.filePath,
      fileName: row.fileName,
      mimeType: row.mimeType,
      sizeBytes: row.sizeBytes,
      createdAt: new Date(row.createdAt),
      expiresAt: new Date(row.expiresAt),
      password: row.password,
      viewCount: row.viewCount,
      maxViews: row.maxViews,
      isOneTime: row.isOneTime === 1,
      userId: row.userId
    };
  }
};

const connectDB = async () => {
  try {
    initDB();
    console.log("SQLite database connected successfully");
  } catch (error) {
    console.error("SQLite initialization error:", error);
    process.exit(1);
  }
};

module.exports = {
  connectDB,
  User,
  Upload,
  db
};
