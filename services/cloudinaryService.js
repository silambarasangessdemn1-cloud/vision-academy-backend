import {cloudinary, isCloudinaryConfigured} from '../config/cloudinary.js';

/**
 * Uploads a file buffer to Cloudinary into the specified folder.
 * @param {Buffer} fileBuffer
 * @param {string} folder - 'website/courses' | 'website/programs' | 'website/gallery'
 * @param {string} mimeType
 * @returns {Promise<{imageUrl: string, cloudinaryPublicId: string}>}
 */
export async function uploadToCloudinary(fileBuffer, folder = 'website/gallery', mimeType = 'image/jpeg') {
  if (!fileBuffer) {
    throw new Error('No file buffer provided for upload.');
  }

  // If Cloudinary is configured with valid credentials, stream to Cloudinary API
  if (isCloudinaryConfigured()) {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          transformation: [{quality: 'auto:good'}, {fetch_format: 'auto'}],
        },
        (error, result) => {
          if (error) {
            console.error('[Cloudinary] Upload Stream Error:', error);
            reject(new Error(`Cloudinary upload failed: ${error.message}`));
          } else {
            resolve({
              imageUrl: result.secure_url || result.url,
              cloudinaryPublicId: result.public_id,
            });
          }
        }
      );

      uploadStream.end(fileBuffer);
    });
  }

  // Fallback mode when Cloudinary keys are not set: Convert buffer to base64 data URI
  const base64Data = fileBuffer.toString('base64');
  const mockPublicId = `${folder.replace(/\//g, '_')}_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const dataUri = `data:${mimeType};base64,${base64Data}`;

  return {
    imageUrl: dataUri,
    cloudinaryPublicId: mockPublicId,
  };
}

/**
 * Deletes an image from Cloudinary by its public ID.
 * @param {string} publicId
 * @returns {Promise<boolean>}
 */
export async function deleteFromCloudinary(publicId) {
  if (!publicId) return false;

  if (isCloudinaryConfigured() && !publicId.includes('data:')) {
    try {
      const result = await cloudinary.uploader.destroy(publicId);
      return result.result === 'ok';
    } catch (error) {
      console.warn(`[Cloudinary] Warning: Failed to delete image ${publicId}:`, error.message);
      return false;
    }
  }

  return true;
}
