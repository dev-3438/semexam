import multer from 'multer';
import { HttpError } from '../utils/http.js';

export const MAX_PDF_BYTES = 15 * 1024 * 1024;

export const pdfUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_PDF_BYTES,
    files: 1,
    fields: 8,
    fieldSize: 10 * 1024
  },
  fileFilter(_req, file, callback) {
    const hasPdfName = file.originalname.toLowerCase().endsWith('.pdf');
    if (file.mimetype !== 'application/pdf' || !hasPdfName) {
      callback(new HttpError(415, 'Only PDF files are allowed.'));
      return;
    }
    callback(null, true);
  }
});
