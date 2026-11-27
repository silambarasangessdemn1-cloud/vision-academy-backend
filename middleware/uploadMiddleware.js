import multer from 'multer';

// Use memory storage so we can stream directly to Cloudinary without leaving orphaned temp files
const storage = multer.memoryStorage();

function fileFilter(req, file, cb) {
  const allowedMimeTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/svg+xml',
  ];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, WEBP, GIF, and SVG images are permitted.'), false);
  }
}

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

export const uploadSingleImage = (fieldName = 'image') => upload.single(fieldName);
export const uploadMultipleImages = (fieldName = 'images', maxCount = 10) => upload.array(fieldName, maxCount);
