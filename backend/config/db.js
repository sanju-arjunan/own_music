import mongoose from 'mongoose'

const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI

  if (!mongoUri) {
    throw new Error(
      'MONGODB_URI is missing. Copy backend/.env.example to backend/.env and set your MongoDB connection string.',
    )
  }

  await mongoose.connect(mongoUri)
  console.log(`MongoDB connected: ${mongoose.connection.host}`)
}

export default connectDB
