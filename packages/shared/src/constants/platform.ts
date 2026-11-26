import { UserRole } from '../types/domain';

export const BOOTSTRAPPED_SUPER_ADMIN_EMAIL = 'manojreddy8022@gmail.com';

export const DEFAULT_SVCE_COLLEGE = {
  id: 'svce',
  name: 'Sri Venkateshwara College of Engineering',
  code: 'SVCE',
  status: 'active' as const,
  address: 'Vidyanagar, Kempegowda International Airport Road, Bengaluru',
  city: 'Bengaluru',
  state: 'Karnataka',
  country: 'India',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.STUDENT]: 'Student',
  [UserRole.DRIVER]: 'Driver',
  [UserRole.COLLEGE_ADMIN]: 'College Administrator',
  [UserRole.SUPER_ADMIN]: 'Platform Super-Admin',
};

export const ROLE_HOME_PATHS: Record<UserRole, string> = {
  [UserRole.STUDENT]: '/student',
  [UserRole.DRIVER]: '/driver',
  [UserRole.COLLEGE_ADMIN]: '/admin',
  [UserRole.SUPER_ADMIN]: '/super-admin',
};

export const DEFAULT_NOTIFICATION_PREFS = {
  tripStarted: true,
  approachingStop: true,
  delayed: true,
  announcements: true,
  emergency: true,
};
