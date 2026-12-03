import { Router } from 'express'
import {
  addSongToPlaylist,
  createPlaylist,
  deletePlaylist,
  getPlaylistById,
  getPlaylists,
  removeSongFromPlaylist,
  updatePlaylist,
} from '../controllers/playlistController.js'
import requireAuth from '../middleware/requireAuth.js'

const router = Router()

router.use(requireAuth)
router.route('/').get(getPlaylists).post(createPlaylist)
router.post('/:id/songs', addSongToPlaylist)
router.delete('/:id/songs/:songId', removeSongFromPlaylist)
router.route('/:id').get(getPlaylistById).put(updatePlaylist).delete(deletePlaylist)

export default router
