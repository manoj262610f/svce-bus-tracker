import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import {
  Announcement,
  AnnouncementCategory,
  AuditLog,
  BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
  Bus,
  College,
  CollegeStatus,
  DEFAULT_NOTIFICATION_PREFS,
  DEFAULT_SVCE_COLLEGE,
  NotificationPreferences,
  RoleRequest,
  Route,
  sanitizeString,
  UserProfile,
  UserRole,
  VALIDATION_CONSTRAINTS,
} from '@shared/index';
import { db, handleFirestoreError, OperationType } from './firebase';

export interface OnboardingProfileInput {
  fullName: string;
  phone?: string;
  collegeId: string;
  requestedRole: 'student' | 'driver' | 'college_admin';
  employeeOrLicenseId?: string;
  notes?: string;
}

export async function ensureUserProfile(
  firebaseUser: User,
  onboarding?: OnboardingProfileInput,
): Promise<UserProfile | null> {
  if (!firebaseUser.emailVerified) {
    return null;
  }

  const userPath = `users/${firebaseUser.uid}`;
  const userRef = doc(db, 'users', firebaseUser.uid);

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const isBootstrappedSuperAdmin =
      (firebaseUser.email || '').toLowerCase() === BOOTSTRAPPED_SUPER_ADMIN_EMAIL.toLowerCase();

    const fullName = sanitizeString(
      onboarding?.fullName || firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
      VALIDATION_CONSTRAINTS.fullName.maxLength,
    );
    const collegeId = sanitizeString(
      (onboarding?.collegeId || DEFAULT_SVCE_COLLEGE.id).toLowerCase(),
      VALIDATION_CONSTRAINTS.collegeId.maxLength,
    );

    const newProfile: Record<string, unknown> = {
      uid: firebaseUser.uid,
      fullName: fullName.length >= 2 ? fullName : 'Campus User',
      email: sanitizeString(firebaseUser.email || '', VALIDATION_CONSTRAINTS.email.maxLength),
      phone: sanitizeString(onboarding?.phone || '', VALIDATION_CONSTRAINTS.phone.maxLength),
      collegeId,
      // Security rule strictly enforces student on self-registration (or bootstrapped super_admin).
      role: isBootstrappedSuperAdmin ? UserRole.SUPER_ADMIN : UserRole.STUDENT,
      status: 'active',
      requestedRole: onboarding?.requestedRole || UserRole.STUDENT,
      notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(userRef, newProfile);

    // If user requested Driver or College Admin during registration, submit verification request
    if (
      !isBootstrappedSuperAdmin &&
      onboarding &&
      onboarding.requestedRole !== 'student' &&
      onboarding.employeeOrLicenseId
    ) {
      try {
        await submitRoleRequest({
          userId: firebaseUser.uid,
          userEmail: firebaseUser.email || '',
          userName: fullName,
          collegeId,
          requestedRole: onboarding.requestedRole,
          employeeOrLicenseId: onboarding.employeeOrLicenseId,
          notes: onboarding.notes,
        });
      } catch (reqErr) {
        console.warn('Role request creation deferred:', reqErr);
      }
    }

    const createdSnap = await getDoc(userRef);
    return createdSnap.exists() ? (createdSnap.data() as UserProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function submitRoleRequest(params: {
  userId: string;
  userEmail: string;
  userName: string;
  collegeId: string;
  requestedRole: 'driver' | 'college_admin';
  employeeOrLicenseId: string;
  notes?: string;
}): Promise<void> {
  const path = 'roleRequests';
  try {
    await addDoc(collection(db, path), {
      userId: params.userId,
      userEmail: sanitizeString(params.userEmail, VALIDATION_CONSTRAINTS.email.maxLength),
      userName: sanitizeString(params.userName, VALIDATION_CONSTRAINTS.fullName.maxLength),
      collegeId: sanitizeString(params.collegeId.toLowerCase(), VALIDATION_CONSTRAINTS.collegeId.maxLength),
      requestedRole: params.requestedRole,
      employeeOrLicenseId: sanitizeString(
        params.employeeOrLicenseId,
        VALIDATION_CONSTRAINTS.employeeOrLicenseId.maxLength,
      ),
      notes: sanitizeString(params.notes || '', VALIDATION_CONSTRAINTS.notes.maxLength),
      status: 'pending',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeActiveColleges(
  onData: (colleges: College[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = 'colleges';
  const q = query(collection(db, path), where('status', '==', 'active'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as College);
      items.sort((a, b) => a.name.localeCompare(b.name));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeAllColleges(onData: (colleges: College[]) => void): Unsubscribe {
  const path = 'colleges';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as College);
      items.sort((a, b) => a.name.localeCompare(b.name));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export async function initializeSvceCollege(actorUid: string): Promise<void> {
  const path = `colleges/${DEFAULT_SVCE_COLLEGE.id}`;
  try {
    const ref = doc(db, 'colleges', DEFAULT_SVCE_COLLEGE.id);
    const existing = await getDoc(ref);
    if (existing.exists()) return;
    await setDoc(ref, {
      ...DEFAULT_SVCE_COLLEGE,
      createdBy: actorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createCollegeTenant(
  input: {
    id: string;
    name: string;
    code: string;
    address: string;
    city?: string;
    state?: string;
    country?: string;
    contactEmail?: string;
    status: CollegeStatus;
  },
  actorUid: string,
): Promise<void> {
  const id = sanitizeString(input.id.toLowerCase(), VALIDATION_CONSTRAINTS.collegeId.maxLength);
  const path = `colleges/${id}`;
  try {
    const ref = doc(db, 'colleges', id);
    await setDoc(ref, {
      id,
      name: sanitizeString(input.name, VALIDATION_CONSTRAINTS.collegeName.maxLength),
      code: sanitizeString(input.code.toUpperCase(), VALIDATION_CONSTRAINTS.collegeCode.maxLength),
      status: input.status,
      address: sanitizeString(input.address, VALIDATION_CONSTRAINTS.address.maxLength),
      city: sanitizeString(input.city || '', 80),
      state: sanitizeString(input.state || '', 80),
      country: sanitizeString(input.country || 'India', 80),
      contactEmail: sanitizeString(input.contactEmail || '', VALIDATION_CONSTRAINTS.email.maxLength),
      createdBy: actorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCollegeStatus(
  collegeId: string,
  status: CollegeStatus,
): Promise<void> {
  const path = `colleges/${collegeId}`;
  try {
    await updateDoc(doc(db, 'colleges', collegeId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeCollegeUsers(
  collegeId: string,
  onData: (users: UserProfile[]) => void,
): Unsubscribe {
  const path = 'users';
  const q = query(collection(db, path), where('collegeId', '==', collegeId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as UserProfile);
      items.sort((a, b) => a.fullName.localeCompare(b.fullName));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export function subscribeAllUsers(onData: (users: UserProfile[]) => void): Unsubscribe {
  const path = 'users';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as UserProfile);
      items.sort((a, b) => a.fullName.localeCompare(b.fullName));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export function subscribeRoleRequests(
  collegeId: string | null,
  onData: (requests: (RoleRequest & { id: string })[]) => void,
): Unsubscribe {
  const path = 'roleRequests';
  const q = collegeId
    ? query(collection(db, path), where('collegeId', '==', collegeId))
    : collection(db, path);
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as RoleRequest),
      }));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export function subscribeUserRoleRequests(
  userId: string,
  onData: (requests: (RoleRequest & { id: string })[]) => void,
): Unsubscribe {
  const path = 'roleRequests';
  const q = query(collection(db, path), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as RoleRequest),
      }));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export async function reviewRoleRequest(
  req: RoleRequest & { id: string },
  decision: 'approved' | 'rejected',
  reviewer: UserProfile,
): Promise<void> {
  const path = `roleRequests/${req.id}`;
  try {
    const batch = writeBatch(db);
    const reqRef = doc(db, 'roleRequests', req.id);
    batch.update(reqRef, {
      status: decision,
      reviewedBy: reviewer.uid,
      reviewedAt: serverTimestamp(),
    });

    if (decision === 'approved') {
      const targetUserRef = doc(db, 'users', req.userId);
      batch.update(targetUserRef, {
        role: req.requestedRole,
        updatedAt: serverTimestamp(),
      });

      if (req.requestedRole === 'driver') {
        const driverRef = doc(db, 'drivers', req.userId);
        batch.set(driverRef, {
          collegeId: req.collegeId,
          userId: req.userId,
          name: req.userName,
          employeeId: req.employeeOrLicenseId,
          availability: 'available',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    const auditRef = doc(collection(db, 'auditLogs'));
    batch.set(auditRef, {
      collegeId: req.collegeId,
      actorId: reviewer.uid,
      actorRole: reviewer.role,
      action: `ROLE_REQUEST_${decision.toUpperCase()}`,
      targetCollection: 'roleRequests',
      targetId: req.id,
      summary: `${decision} ${req.requestedRole} request for ${req.userEmail}`,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOwnProfile(
  uid: string,
  updates: {
    fullName: string;
    phone: string;
    collegeId: string;
    notificationPrefs: NotificationPreferences;
  },
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      fullName: sanitizeString(updates.fullName, VALIDATION_CONSTRAINTS.fullName.maxLength),
      phone: sanitizeString(updates.phone, VALIDATION_CONSTRAINTS.phone.maxLength),
      collegeId: sanitizeString(updates.collegeId.toLowerCase(), VALIDATION_CONSTRAINTS.collegeId.maxLength),
      notificationPrefs: updates.notificationPrefs,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserRoleOrStatus(
  targetUserId: string,
  updates: Partial<Pick<UserProfile, 'role' | 'status' | 'assignedBusId' | 'assignedRouteId' | 'assignedStopId'>>,
): Promise<void> {
  const path = `users/${targetUserId}`;
  try {
    await updateDoc(doc(db, 'users', targetUserId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeCollegeBuses(
  collegeId: string,
  onData: (buses: Bus[]) => void,
): Unsubscribe {
  const path = 'buses';
  const q = query(collection(db, path), where('collegeId', '==', collegeId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Bus, 'id'>) }));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export function subscribeCollegeRoutes(
  collegeId: string,
  onData: (routes: Route[]) => void,
): Unsubscribe {
  const path = 'routes';
  const q = query(collection(db, path), where('collegeId', '==', collegeId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Route, 'id'>) }));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export function subscribeCollegeAnnouncements(
  collegeId: string,
  onData: (items: Announcement[]) => void,
): Unsubscribe {
  const path = 'announcements';
  const q = query(
    collection(db, path),
    where('collegeId', '==', collegeId),
    orderBy('createdAt', 'desc'),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Announcement, 'id'>),
      }));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export async function publishAnnouncement(params: {
  collegeId: string;
  title: string;
  message: string;
  category: AnnouncementCategory;
  author: UserProfile;
}): Promise<void> {
  const path = 'announcements';
  try {
    await addDoc(collection(db, path), {
      collegeId: params.collegeId,
      title: sanitizeString(params.title, VALIDATION_CONSTRAINTS.announcementTitle.maxLength),
      message: sanitizeString(params.message, VALIDATION_CONSTRAINTS.announcementMessage.maxLength),
      category: params.category,
      authorId: params.author.uid,
      authorName: sanitizeString(params.author.fullName, VALIDATION_CONSTRAINTS.fullName.maxLength),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeCollegeAuditLogs(
  collegeId: string,
  onData: (logs: AuditLog[]) => void,
): Unsubscribe {
  const path = 'auditLogs';
  const q = query(collection(db, path), where('collegeId', '==', collegeId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AuditLog, 'id'>),
      }));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}
