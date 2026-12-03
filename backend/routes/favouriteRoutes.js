import { Router } from 'express'
import {
  addFavourite,
  getFavourites,
  removeFavourite,
} from '../controllers/favouriteController.js'
import requireAuth from '../middleware/requireAuth.js'

const router = Router()

router.use(requireAuth)
router.get('/', getFavourites)
router.post('/:songId', addFavourite)
router.delete('/:songId', removeFavourite)

export default router
