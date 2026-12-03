import { Router } from 'express'
import {
  createAdminUser,
  deleteAdminUser,
  getAdminStats,
  getAdminUsers,
  updateUserRole,
} from '../controllers/adminController.js'
import requireAdmin from '../middleware/requireAdmin.js'
import requireAuth from '../middleware/requireAuth.js'

const router = Router()

router.post('/users', requireAuth, requireAdmin, createAdminUser)
router.get('/stats', requireAuth, requireAdmin, getAdminStats)
router.get('/users', requireAuth, requireAdmin, getAdminUsers)
router.patch('/users/:id/role', requireAuth, requireAdmin, updateUserRole)
router.delete('/users/:id', requireAuth, requireAdmin, deleteAdminUser)

export default router
