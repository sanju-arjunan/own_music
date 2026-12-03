import { Router } from 'express'
import {
  getSongById,
  getSongGenres,
  getSongs,
  searchSongs,
  deleteSong,
  updateSong,
  uploadSong,
} from '../controllers/songController.js'
import { getMusicDiscovery } from '../controllers/discoveryController.js'
import requireAdmin from '../middleware/requireAdmin.js'
import requireAuth from '../middleware/requireAuth.js'
import uploadSongFiles from '../middleware/uploadSongFiles.js'

const router = Router()

router.get('/', getSongs)
router.get('/search', searchSongs)
router.get('/genres', getSongGenres)
router.get('/discovery', requireAuth, getMusicDiscovery)
router.get('/:id', getSongById)
router.post('/', requireAuth, requireAdmin, uploadSongFiles, uploadSong)
router.put('/:id', requireAuth, requireAdmin, uploadSongFiles, updateSong)
router.delete('/:id', requireAuth, requireAdmin, deleteSong)

export default router
