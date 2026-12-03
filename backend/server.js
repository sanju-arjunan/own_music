import cors from 'cors'
import 'dotenv/config'
import express from 'express'
import cookieParser from 'cookie-parser'
import connectDB from './config/db.js'
import authRoutes from './routes/authRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import songRoutes from './routes/songRoutes.js'
import playlistRoutes from './routes/playlistRoutes.js'
import favouriteRoutes from './routes/favouriteRoutes.js'
import recentlyPlayedRoutes from './routes/recentlyPlayedRoutes.js'
import errorHandler from './middleware/errorHandler.js'

const app = express()
const port = process.env.PORT || 5000

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  }),
)
app.use(express.json())
app.use(cookieParser())

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok', message: 'Spotify Clone API is running' })
})

app.use('/api/auth', authRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/songs', songRoutes)
app.use('/api/playlists', playlistRoutes)
app.use('/api/favourites', favouriteRoutes)
app.use('/api/recently-played', recentlyPlayedRoutes)
app.use(errorHandler)

const startServer = async () => {
  await connectDB()

  app.listen(port, () => {
    console.log(`API server listening on http://localhost:${port}`)
  })
}

startServer().catch((error) => {
  console.error('Unable to start API server:', error.message)
  process.exit(1)
})
