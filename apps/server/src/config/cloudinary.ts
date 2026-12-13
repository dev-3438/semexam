
import { randomUUID } from 'node:crypto';
import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary';
import { env } from './env.js';
import { HttpError } from '../utils/http.js';

export const cloudinaryConfigured = Boolean(
  env.CLOUDINARY_CLOUD_NAME &&
  env.CLOUDINARY_API_KEY &&
  env.CLOUDINARY_API_SECRET
);

if (cloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true
  });
}

function requireCloudinary(): void {
  if (!cloudinaryConfigured) {
    throw new HttpError(
      503,
      'PDF storage is not configured. Ask an administrator to configure Cloudinary.'
    );
  }
}

export async function uploadPdf(
  buffer: Buffer
): Promise<UploadApiResponse> {
  requireCloudinary();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: 'raw',
        folder: 'semester-ai/materials',
        public_id: `${randomUUID()}.pdf`,
        overwrite: false,
        use_filename: false,
        unique_filename: false
      },
      (error, result) => {
        if (error || !result) {
          // Log diagnostic information without exposing credentials.
          console.error('Cloudinary upload failed:', {
            message: error?.message,
            http_code: (
              error as { http_code?: number } | undefined
            )?.http_code,
            name: error?.name
          });

          reject(
            new HttpError(
              502,
              'Cloudinary could not store this PDF. Please retry.'
            )
          );
          return;
        }

        console.info('Cloudinary PDF uploaded successfully:', {
          public_id: result.public_id,
          resource_type: result.resource_type,
          type: result.type,
          version: result.version,
          format: result.format
        });

        resolve(result);
      }
    );

    stream.on('error', (error: Error) => {
      console.error('Cloudinary upload stream error:', {
        message: error.message,
        name: error.name
      });

      reject(
        new HttpError(
          502,
          'Cloudinary upload stream failed. Please retry.'
        )
      );
    });

    stream.end(buffer);
  });
}

export async function deletePdf(publicId: string): Promise<void> {
  requireCloudinary();

  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: 'raw',
      type: 'upload',
      invalidate: true
    });

    if (result.result !== 'ok' && result.result !== 'not found') {
      console.error('Cloudinary deletion failed:', {
        public_id: publicId,
        result: result.result
      });

      throw new HttpError(
        502,
        'Cloudinary could not remove this PDF. Please retry.'
      );
    }

    console.info('Cloudinary PDF deletion completed:', {
      public_id: publicId,
      result: result.result
    });
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }

    console.error('Cloudinary deletion error:', {
      public_id: publicId,
      message: error instanceof Error ? error.message : 'Unknown error'
    });

    throw new HttpError(
      502,
      'Cloudinary could not remove this PDF. Please retry.'
    );
  }
}
