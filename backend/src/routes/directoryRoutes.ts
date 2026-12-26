import { Hono } from 'hono';
import { directoryController } from '../controllers/directoryController.js';

export const directoryRoutes = new Hono();

directoryRoutes.use('*', async (c, next) => {
  await next();
  if (c.res.status === 200) c.header('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');
});

directoryRoutes.get('/', directoryController.getIndex);
directoryRoutes.get('/towns/:townId', directoryController.getTown);
directoryRoutes.get('/establishments/:id', directoryController.getEstablishment);
