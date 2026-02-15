const fs = require("fs");
const { Upload } = require("./db");

const cleanupExpired = async () => {
  try {
    const now = new Date();
    // Pass date as ISO string for SQLite compatibility
    const expired = await Upload.find({ expiresAt: { $lte: now.toISOString() } });
    
    for (const item of expired) {
      if (item.type === "file" && item.filePath) {
        try {
          fs.unlinkSync(item.filePath);
        } catch (_) {
          // ignore missing files
        }
      }
      await Upload.deleteOne({ id: item.id });
    }
    
    if (expired.length > 0) {
      console.log(`Cleaned up ${expired.length} expired items`);
    }
  } catch (error) {
    console.error("Cleanup error:", error);
  }
};

const startCleanupJob = (intervalMs = 60_000) => {
  cleanupExpired();
  return setInterval(cleanupExpired, intervalMs);
};

module.exports = { startCleanupJob, cleanupExpired };
