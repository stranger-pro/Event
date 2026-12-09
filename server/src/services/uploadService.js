const cloudinary = require('../config/cloudinary');
const ApiError = require('../utils/ApiError');

function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

// Upload an in-memory file buffer to Cloudinary using upload_stream
function uploadToCloudinary(buffer, folder = 'event-platform') {
  if (!isCloudinaryConfigured()) {
    throw new ApiError(500, 'Cloudinary is not configured on the server');
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'image' },
      (error, result) => {
        if (error) {
          return reject(new ApiError(500, 'Failed to upload image to Cloudinary'));
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
}

// Delete an existing image from Cloudinary by publicId
async function deleteFromCloudinary(publicId) {
  if (!publicId || !isCloudinaryConfigured()) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.error('Cloudinary delete error:', err.message);
  }
}

module.exports = {
  uploadToCloudinary,
  deleteFromCloudinary,
};
