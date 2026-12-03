import { v2 as cloudinary } from 'cloudinary'

const configureCloudinary = () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } =
    process.env

  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    const error = new Error(
      'File uploads are unavailable. Configure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env.',
    )
    error.statusCode = 503
    throw error
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  })

  return cloudinary
}

export const uploadBuffer = (buffer, folder, resourceType) =>
  new Promise((resolve, reject) => {
    const client = configureCloudinary()

    client.uploader
      .upload_stream(
        { folder, resource_type: resourceType, unique_filename: true },
        (error, result) => {
          if (error) {
            reject(error)
          } else if (!result) {
            reject(new Error('Cloudinary returned no upload result.'))
          } else {
            resolve(result)
          }
        },
      )
      .end(buffer)
  })

export const deleteAsset = (publicId, resourceType) =>
  configureCloudinary().uploader.destroy(publicId, {
    resource_type: resourceType,
    invalidate: true,
  })
