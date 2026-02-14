const fs = require("fs");
const { Upload } = require("./db");

const cleanupExpired = async () => {
  try {
    const now = new Date();
    const expired = await Upload.find({ expiresAt: { $lte: now } });
    
    for (const item of expired) {
      if (item.type === "file" && item.filePath) {
        try {
          fs.unlinkSync(item.filePath);
        } catch (_) {
          // ignore missing files
        }
      }
      await Upload.deleteOne({ _id: item._id });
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
