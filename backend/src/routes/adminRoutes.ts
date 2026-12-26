import { Hono } from 'hono';
import { adminController } from '../controllers/adminController.js';
import { authMiddleware, requireAccount, requireAdmin, requireStaffOrAdmin } from '../middleware/auth.js';
import { accessController } from '../controllers/accessController.js';
import { statsController } from '../controllers/statsController.js';
import { validateBody, validateQuery } from '../middleware/validator.js';
import { statsQuerySchema } from '../validators/statsValidator.js';
import { reviewClaimSchema } from '../validators/accessValidator.js';

export const adminRoutes = new Hono();

adminRoutes.get('/snapshot', authMiddleware(), requireStaffOrAdmin, adminController.snapshot);
adminRoutes.get('/stats', authMiddleware(), requireStaffOrAdmin, validateQuery(statsQuerySchema), statsController.adminStats);
adminRoutes.get('/claims', authMiddleware(), requireAdmin, accessController.listClaims);
adminRoutes.post('/claims/:id/review', authMiddleware(), requireAdmin, validateBody(reviewClaimSchema), accessController.reviewClaim);
adminRoutes.delete('/invitations/:id', authMiddleware(), requireAccount, accessController.revokeInvitation);
