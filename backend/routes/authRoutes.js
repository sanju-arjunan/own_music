import { Router } from 'express'
import {
  changePassword,
  getProfile,
  login,
  logout,
  register,
  updateProfile,
} from '../controllers/authController.js'
import requireAuth from '../middleware/requireAuth.js'

const router = Router()

router.post('/register', register)
router.post('/login', login)
router.post('/logout', logout)
router.get('/profile', requireAuth, getProfile)
router.put('/profile', requireAuth, updateProfile)
router.put('/password', requireAuth, changePassword)

export default router
