const cloudinary = require('cloudinary').v2;
const multer     = require('multer');
const path       = require('path');
const fs         = require('fs');
const { Readable } = require('stream');

const isCloudinaryConfigured =
  !!process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_CLOUD_NAME !== 'your_cloud_name';

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key:    process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  console.log('✓ Cloudinary configured — images will upload to the cloud');
} else {
  console.log('⚠  Cloudinary not configured — images saved to backend/uploads/ (local only)');
}

// Explicit allowlist: SVG is an 'image/' MIME type but can contain embedded
// JavaScript and must never be accepted. Only safe raster formats are allowed.
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_EXTENSIONS  = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits:  { fileSize: 10 * 1024 * 1024 }, // 10 MB per file
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED_MIME_TYPES.has(file.mimetype) && ALLOWED_EXTENSIONS.has(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, and WebP images are allowed'), false);
    }
  },
});

// Upload a single buffer to Cloudinary, returns the secure HTTPS URL
const uploadToCloudinary = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder:           'nesthaven/listings',
        allowed_formats:  ['jpg', 'jpeg', 'png', 'webp'],
        transformation:   [{ width: 1200, height: 900, crop: 'limit', quality: 'auto' }],
      },
      (error, result) => {
        if (error) reject(error);
        else resolve(result.secure_url);
      }
    );
    Readable.from(buffer).pipe(stream);
  });

// Save a single buffer to local disk, returns the full URL.
// Re-validates extension even though multer already filtered — defense in depth.
const saveLocally = (buffer, originalname) => {
  const ext = path.extname(originalname).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) throw new Error('Invalid file extension');

  const uploadDir = path.join(__dirname, '../uploads');
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

  const base     = path.basename(originalname, ext).replace(/\s+/g, '-').slice(0, 60);
  const filename = `${Date.now()}-${base}${ext}`;

  fs.writeFileSync(path.join(uploadDir, filename), buffer);

  const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
  return `${baseUrl}/uploads/${filename}`;
};

// Process all uploaded files — returns an array of public URLs
const processImages = (files = []) => {
  if (!files.length) return Promise.resolve([]);
  return Promise.all(
    files.map((f) =>
      isCloudinaryConfigured
        ? uploadToCloudinary(f.buffer)
        : Promise.resolve(saveLocally(f.buffer, f.originalname))
    )
  );
};

module.exports = { cloudinary, upload, isCloudinaryConfigured, processImages };
