import path from 'path';
import multer from 'multer';
import { AppError } from '../utils/AppError.js';

export const MAX_SNAPSHOT_FILE_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_EXTENSIONS = new Set(['.tf', '.json']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_SNAPSHOT_FILE_BYTES,
    files: 1,
  },
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return cb(
        new AppError(
          'Unsupported file type. Only .tf, .tf.json, and .json files are allowed.',
          400,
          'INVALID_FILE_TYPE'
        )
      );
    }
    cb(null, true);
  },
});

const singleFileUpload = upload.single('file');

/**
 * Conditionally parse multipart/form-data file uploads while passing through application/json bodies.
 */
export function snapshotUploadMiddleware(req, res, next) {
  if (!req.is('multipart/form-data')) {
    return next();
  }

  singleFileUpload(req, res, (err) => {
    if (!err) return next();

    if (err instanceof AppError) {
      return next(err);
    }

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(
          new AppError(
            `Configuration file exceeds maximum size of ${MAX_SNAPSHOT_FILE_BYTES / (1024 * 1024)} MB`,
            400,
            'FILE_TOO_LARGE'
          )
        );
      }
      return next(new AppError(err.message, 400, 'UPLOAD_ERROR'));
    }

    return next(err);
  });
}

