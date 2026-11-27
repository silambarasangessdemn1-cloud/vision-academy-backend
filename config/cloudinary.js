import {v2 as cloudinary} from 'cloudinary';

const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;

const isConfigured = Boolean(
  cloudName &&
  apiKey &&
  apiSecret &&
  cloudName !== 'your_cloud_name' &&
  apiSecret !== 'mock_cloudinary_secret_key'
);

if (isConfigured) {
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
  console.log(`[Cloudinary] Configured successfully for cloud: ${cloudName}`);
} else {
  console.log('[Cloudinary] Note: Cloudinary credentials not fully configured; using high-res data URL / local fallback storage.');
}

export function isCloudinaryConfigured() {
  return isConfigured;
}

export {cloudinary};
export default cloudinary;
