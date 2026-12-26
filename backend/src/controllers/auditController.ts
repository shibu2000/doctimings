import type { Context } from 'hono';
import { desc } from 'drizzle-orm';
import { getDb } from '../db/index.js';
import * as schema from '../db/schema.js';
import { pageParams, paginate } from '../lib/http.js';

export const auditController = {
  getAuditLogs: async (c: Context) => {
    const { entityType, entityId, action, actorId } = c.req.query();
    const { page, limit } = pageParams(c);

    const list = (await getDb().select().from(schema.auditLogs).orderBy(desc(schema.auditLogs.timestamp))).filter(
      l =>
        (!entityType || entityType === 'All' || l.entityType.toLowerCase() === entityType.toLowerCase()) &&
        (!entityId || l.entityId === entityId) &&
        (!action || action === 'All' || l.action.toLowerCase() === action.toLowerCase()) &&
        (!actorId || l.actorId === actorId)
    );

    return c.json({ success: true, ...paginate(list, page, limit) });
  }
};
