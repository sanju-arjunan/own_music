import mongoose from 'mongoose'

const externalLinkSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    url: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
    },
  },
  { _id: false },
)

const songSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
  },
  artist: {
    type: String,
    required: true,
    trim: true,
    maxlength: 150,
  },
  album: {
    type: String,
    trim: true,
    default: '',
    maxlength: 150,
  },
  genre: {
    type: String,
    required: true,
    trim: true,
    maxlength: 80,
  },
  coverImage: {
    type: String,
    trim: true,
    default: '',
    maxlength: 2048,
  },
  coverSource: {
    type: String,
    enum: ['cloudinary', 'external', 'none'],
    default: 'cloudinary',
  },
  audioSource: {
    type: String,
    enum: ['cloudinary', 'external', 'none'],
    default: 'cloudinary',
  },
  audioUrl: {
    type: String,
    trim: true,
    default: '',
  },
  externalUrl: {
    type: String,
    trim: true,
    maxlength: 2048,
  },
  externalLinks: {
    type: [externalLinkSchema],
    default: [],
    validate: {
      validator: (links) => links.length <= 10,
      message: 'A song can have at most 10 online links.',
    },
  },
  audioPublicId: {
    type: String,
    trim: true,
    select: false,
  },
  coverPublicId: {
    type: String,
    trim: true,
    select: false,
  },
  duration: {
    type: Number,
    min: 0,
    default: 0,
  },
  playCount: {
    type: Number,
    min: 0,
    default: 0,
  },
  lastPlayedAt: {
    type: Date,
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
})

const Song = mongoose.model('Song', songSchema)

export default Song
