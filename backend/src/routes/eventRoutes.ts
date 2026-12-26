import { Hono } from 'hono';
import { statsController } from '../controllers/statsController.js';
import { optionalAuthMiddleware } from '../middleware/auth.js';
import { rateLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validator.js';
import { statEventSchema } from '../validators/statsValidator.js';

const eventLimit = rateLimiter({ windowMs: 60 * 60 * 1000, max: 120, message: 'Too many events from this device. Try again later.' });

export const eventRoutes = new Hono();

eventRoutes.post('/', eventLimit, optionalAuthMiddleware(), validateBody(statEventSchema), statsController.recordEvent);
