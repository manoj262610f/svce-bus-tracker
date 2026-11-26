export enum UserRole {
  STUDENT = 'student',
  DRIVER = 'driver',
  COLLEGE_ADMIN = 'college_admin',
  SUPER_ADMIN = 'super_admin',
}

export type AccountStatus = 'active' | 'pending' | 'suspended';
export type CollegeStatus = 'active' | 'pending' | 'suspended';
export type BusStatus = 'active' | 'inactive' | 'on_route' | 'delayed' | 'offline' | 'maintenance';
export type DriverAvailability = 'available' | 'on_trip' | 'off_duty';
export type TripStatus =
  | 'scheduled'
  | 'boarding'
  | 'in_progress'
  | 'delayed'
  | 'completed'
  | 'cancelled'
  | 'emergency';
export type AnnouncementCategory = 'schedule' | 'holiday' | 'route_change' | 'notice' | 'emergency';
export type RoleRequestStatus = 'pending' | 'approved' | 'rejected';

export interface NotificationPreferences {
  tripStarted: boolean;
  approachingStop: boolean;
  delayed: boolean;
  announcements: boolean;
  emergency: boolean;
}

export interface College {
  id: string;
  name: string;
  code: string;
  status: CollegeStatus;
  address: string;
  city?: string;
  state?: string;
  country?: string;
  contactEmail?: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone?: string;
  collegeId: string;
  role: UserRole;
  status: AccountStatus;
  requestedRole?: 'student' | 'driver' | 'college_admin';
  assignedBusId?: string;
  assignedRouteId?: string;
  assignedStopId?: string;
  notificationPrefs?: NotificationPreferences;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RoleRequest {
  id?: string;
  userId: string;
  userEmail: string;
  userName: string;
  collegeId: string;
  requestedRole: 'driver' | 'college_admin';
  employeeOrLicenseId: string;
  notes?: string;
  status: RoleRequestStatus;
  reviewedBy?: string;
  reviewedAt?: unknown;
  createdAt?: unknown;
}

export interface Bus {
  id: string;
  collegeId: string;
  busNumber: string;
  registrationNumber?: string;
  vehicleModel?: string;
  vehicleType?: string;
  capacity: number;
  driverId?: string;
  routeId?: string;
  status: BusStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Driver {
  id: string;
  collegeId: string;
  userId: string;
  name: string;
  phone?: string;
  employeeId: string;
  assignedBusId?: string;
  assignedRouteId?: string;
  availability: DriverAvailability;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Route {
  id: string;
  collegeId: string;
  routeName: string;
  routeCode?: string;
  startLocation: string;
  endLocation: string;
  stopIds: string[];
  distanceKm?: number;
  estimatedDurationMinutes?: number;
  status: 'active' | 'inactive';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Stop {
  id: string;
  collegeId: string;
  routeId: string;
  stopName: string;
  address?: string;
  latitude: number;
  longitude: number;
  sequenceNumber: number;
  expectedArrivalTime?: string;
  geofenceRadiusMeters?: number;
  status: 'active' | 'inactive';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Trip {
  id: string;
  collegeId: string;
  busId: string;
  routeId: string;
  driverId: string;
  status: TripStatus;
  startedAt?: unknown;
  endedAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LiveLocation {
  collegeId: string;
  busId: string;
  tripId: string;
  driverId: string;
  latitude: number;
  longitude: number;
  speed?: number;
  heading?: number;
  accuracy?: number;
  trackingStatus: 'active' | 'paused' | 'stopped';
  updatedAt?: unknown;
}

export interface Announcement {
  id: string;
  collegeId: string;
  title: string;
  message: string;
  category: AnnouncementCategory;
  authorId: string;
  authorName: string;
  createdAt?: unknown;
}

export interface AuditLog {
  id: string;
  collegeId: string;
  actorId: string;
  actorRole: UserRole;
  action: string;
  targetCollection: string;
  targetId: string;
  summary: string;
  createdAt?: unknown;
}
