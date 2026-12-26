import { ADMIN_ROLES, STAFF_ROLES } from './constants';
import type { Role } from './types';

export const isAdminRole = (role: Role) => (ADMIN_ROLES as readonly Role[]).includes(role);

export const isPanelRole = (role: Role) => (STAFF_ROLES as readonly Role[]).includes(role);
