import mongoose from 'mongoose'

const playlistSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
  },
  description: {
    type: String,
    trim: true,
    default: '',
    maxlength: 500,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  songs: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Song',
    },
  ],
  createdAt: {
    type: Date,
    default: Date.now,
  },
})

const Playlist = mongoose.model('Playlist', playlistSchema)

export default Playlist
