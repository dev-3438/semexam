import mongoose from 'mongoose';
import multer from 'multer';
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { HttpError } from '../utils/http.js';

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({ message: `No API route found for ${req.method} ${req.path}.` });
};

export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ message: 'PDF files must be 15 MB or smaller.' });
    }
    return res.status(400).json({ message: 'The file upload request is invalid.' });
  }

  if (error instanceof ZodError) {
    return res.status(400).json({
      message: 'Please check the submitted information.',
      errors: error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message
      }))
    });
  }

  if (error instanceof HttpError) {
    return res.status(error.statusCode).json({
      message: error.message,
      ...(error.details ? { details: error.details } : {})
    });
  }

  if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
    return res.status(400).json({ message: 'The submitted information is invalid.' });
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  ) {
    return res.status(409).json({ message: 'A record with these unique values already exists.' });
  }

  console.error('Unhandled request error:', error);
  return res.status(500).json({ message: 'Something went wrong. Please try again.' });
};
