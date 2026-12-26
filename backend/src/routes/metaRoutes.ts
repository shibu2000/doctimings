import { Hono } from 'hono';
import { metaController } from '../controllers/metaController.js';

export const metaRoutes = new Hono();

metaRoutes.get('/', metaController.getMeta);
