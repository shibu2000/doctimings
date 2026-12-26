import { Hono } from 'hono';
import { liveController } from '../controllers/liveController.js';
import { authMiddleware, optionalAuthMiddleware, requireAccount } from '../middleware/auth.js';
import { validateBody, validateQuery } from '../middleware/validator.js';
import { liveQuerySchema, updateLiveSchema } from '../validators/liveValidator.js';

export const liveRoutes = new Hono();

liveRoutes.get('/', optionalAuthMiddleware(), validateQuery(liveQuerySchema), liveController.getLive);
liveRoutes.patch('/:doctorId/:establishmentId', authMiddleware(), requireAccount, validateBody(updateLiveSchema), liveController.updateLive);
liveRoutes.delete('/:doctorId/:establishmentId', authMiddleware(), requireAccount, liveController.clearLive);
