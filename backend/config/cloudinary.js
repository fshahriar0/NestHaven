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

// Always use memory storage so we control where files go in the controller
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    file.mimetype.startsWith('image/')
      ? cb(null, true)
      : cb(new Error('Only image files are allowed'), false);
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

// Save a single buffer to local disk, returns the full URL
const saveLocally = (buffer, originalname) => {
  const uploadDir = path.join(__dirname, '../uploads');
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

  const ext      = path.extname(originalname);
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
