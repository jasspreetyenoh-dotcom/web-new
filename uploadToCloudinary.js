const cloudinary = require('cloudinary').v2;
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: '.env.local' });

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

if (!process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET || process.env.CLOUDINARY_API_KEY === 'your_api_key_here') {
  console.error("❌ CLOUDINARY_API_KEY or CLOUDINARY_API_SECRET is missing or invalid in .env.local!");
  process.exit(1);
}

// Fetch all existing Cloudinary public IDs so we don't re-upload what's already there
async function getExistingCloudinaryIds(prefixes = ['projects', 'logos', 'assets']) {
  const existing = new Set();
  for (const prefix of prefixes) {
    for (const resource_type of ['image', 'video']) {
      let next_cursor = null;
      try {
        do {
          const res = await cloudinary.api.resources({
            resource_type,
            type: 'upload',
            prefix,
            max_results: 500,
            next_cursor
          });
          for (const r of res.resources) {
            existing.add(r.public_id);
          }
          next_cursor = res.next_cursor;
        } while (next_cursor);
      } catch (err) {
        console.warn(`Warning fetching ${resource_type} with prefix ${prefix}:`, err.message);
      }
    }
  }
  return existing;
}

async function uploadFolder(dir, parentFolder, existingIds, stats = { uploaded: 0, skipped: 0, failed: 0 }) {
  if (!fs.existsSync(dir)) return stats;
  const items = fs.readdirSync(dir);

  for (const item of items) {
    if (item.startsWith('.')) continue; // skip hidden files

    const fullPath = path.join(dir, item);
    const stat = fs.statSync(fullPath);

    if (stat.isDirectory()) {
      await uploadFolder(fullPath, `${parentFolder}/${item}`, existingIds, stats);
    } else {
      const ext = path.parse(item).ext.toLowerCase();
      // Skip unsupported files
      if (!['.jpg', '.jpeg', '.png', '.webp', '.svg', '.gif', '.mp4', '.mov', '.avi', '.webm'].includes(ext)) {
        continue;
      }

      const publicId = path.parse(item).name;
      const expectedCloudinaryId = `${parentFolder}/${publicId}`;
      const isVideo = ['.mp4', '.mov', '.avi', '.webm'].includes(ext);

      if (existingIds.has(expectedCloudinaryId)) {
        console.log(`⏩ Already exists on Cloudinary: ${expectedCloudinaryId}`);
        stats.skipped++;
        continue;
      }

      console.log(`⬆️ Uploading [${isVideo ? 'VIDEO' : 'IMAGE'}]: ${item} -> ${parentFolder}...`);
      try {
        await cloudinary.uploader.upload(fullPath, {
          folder: parentFolder,
          public_id: publicId,
          resource_type: isVideo ? 'video' : 'image',
          use_filename: true,
          unique_filename: false,
          overwrite: true
        });
        existingIds.add(expectedCloudinaryId);
        stats.uploaded++;
        console.log(`✅ Uploaded: ${expectedCloudinaryId}`);
      } catch (uploadError) {
        stats.failed++;
        console.error(`❌ Failed to upload ${item}:`, uploadError.message);
      }
    }
  }
  return stats;
}

async function main() {
  console.log("🚀 Initializing Cloudinary Bulk Upload...");
  console.log("🔍 Checking existing Cloudinary resources...");
  const existingIds = await getExistingCloudinaryIds(['projects', 'logos', 'assets']);
  console.log(`ℹ️ Found ${existingIds.size} existing items on Cloudinary.`);

  const foldersToUpload = [
    { dir: path.join(__dirname, 'public', 'projects'), prefix: 'projects' },
    { dir: path.join(__dirname, 'public', 'logos'), prefix: 'logos' },
    { dir: path.join(__dirname, 'public', 'assets'), prefix: 'assets' }
  ];

  const overallStats = { uploaded: 0, skipped: 0, failed: 0 };

  for (const { dir, prefix } of foldersToUpload) {
    console.log(`\n📂 Scanning folder: ${prefix} (${dir})...`);
    await uploadFolder(dir, prefix, existingIds, overallStats);
  }

  console.log("\n=================================");
  console.log("🎉 Cloudinary Sync Complete!");
  console.log(`✅ Newly Uploaded: ${overallStats.uploaded}`);
  console.log(`⏩ Already Present (Skipped): ${overallStats.skipped}`);
  console.log(`❌ Failed: ${overallStats.failed}`);
  console.log("=================================\n");
}

main().catch((err) => {
  console.error("Fatal upload error:", err);
  process.exit(1);
});

