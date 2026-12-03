import multer from 'multer'

const allowedAudioTypes = new Set([
  'audio/aac',
  'audio/flac',
  'audio/m4a',
  'audio/mp4',
  'audio/mpeg',
  'audio/ogg',
  'audio/wav',
  'audio/webm',
  'audio/x-wav',
  'audio/x-m4a',
])

const allowedImageTypes = new Set([
  'image/avif',
  'image/jpeg',
  'image/png',
  'image/webp',
])

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024,
    files: 2,
    fields: 10,
  },
  fileFilter: (request, file, callback) => {
    const validType =
      (file.fieldname === 'audioFile' && allowedAudioTypes.has(file.mimetype)) ||
      (file.fieldname === 'coverFile' && allowedImageTypes.has(file.mimetype))

    if (!validType) {
      const error = new Error(
        'Use a supported audio file for audioFile and an image for coverFile.',
      )
      error.statusCode = 400
      return callback(error)
    }

    return callback(null, true)
  },
})

const uploadSongFiles = upload.fields([
  { name: 'audioFile', maxCount: 1 },
  { name: 'coverFile', maxCount: 1 },
])

export default uploadSongFiles
