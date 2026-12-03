import { Router } from 'express'
import {
  getRecentlyPlayed,
  recordRecentlyPlayed,
} from '../controllers/recentlyPlayedController.js'
import requireAuth from '../middleware/requireAuth.js'

const router = Router()

router.use(requireAuth)
router.get('/', getRecentlyPlayed)
router.post('/:songId', recordRecentlyPlayed)

export default router
