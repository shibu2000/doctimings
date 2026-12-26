import { AccessRole } from '../types';

const HONORIFIC = /^(dr|prof|mr|mrs|ms)\.?\s+/i;

export const initialsOf = (name: string) =>
  name
    .replace(HONORIFIC, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0])
    .join('')
    .toUpperCase();

export const ROLE_LABEL: Record<AccessRole, string> = {
  Owner: 'Owner',
  Staff: 'Counter staff',
  Doctor: 'Doctor',
};
