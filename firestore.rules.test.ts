/**
 * Security Rules Unit Verification Spec — SVCE Bus Tracker
 * Run against Firebase Emulator Suite (`@firebase/rules-unit-testing`) in Stage 9 / local emulator runs.
 * Documents all 12 Dirty Dozen adversarial assertions required by Phase 0 TDD.
 */

export interface DirtyDozenTestCase {
  id: number;
  name: string;
  collection: string;
  actor: { uid: string; role: string; collegeId: string; emailVerified: boolean };
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenTestCase[] = [
  {
    id: 1,
    name: 'Reject privilege escalation to super_admin on user profile creation',
    collection: 'users/student_attacker',
    actor: { uid: 'student_attacker', role: 'student', collegeId: 'svce', emailVerified: true },
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Reject self-promotion from student to college_admin on update',
    collection: 'users/student_attacker',
    actor: { uid: 'student_attacker', role: 'student', collegeId: 'svce', emailVerified: true },
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Reject shadow ghost fields on user profile creation',
    collection: 'users/student_attacker',
    actor: { uid: 'student_attacker', role: 'student', collegeId: 'svce', emailVerified: true },
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Reject cross-tenant bus read from another college',
    collection: 'buses/college_b_bus_1',
    actor: { uid: 'svce_student', role: 'student', collegeId: 'svce', emailVerified: true },
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Reject cross-tenant announcement write by college_admin of another college',
    collection: 'announcements/ann_cross_tenant',
    actor: { uid: 'svce_admin', role: 'college_admin', collegeId: 'svce', emailVerified: true },
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Reject student writing GPS coordinates to liveLocations',
    collection: 'liveLocations/bus_01',
    actor: { uid: 'svce_student', role: 'student', collegeId: 'svce', emailVerified: true },
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Reject student reading another user PII document',
    collection: 'users/other_student',
    actor: { uid: 'svce_student', role: 'student', collegeId: 'svce', emailVerified: true },
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Reject path ID poisoning with invalid characters or oversized IDs',
    collection: 'colleges/invalid$$id',
    actor: { uid: 'super_admin_uid', role: 'super_admin', collegeId: 'svce', emailVerified: true },
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Reject forged client timestamp not matching request.time',
    collection: 'announcements/ann_forged_time',
    actor: { uid: 'svce_admin', role: 'college_admin', collegeId: 'svce', emailVerified: true },
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Reject announcement referencing non-existent collegeId',
    collection: 'announcements/ann_orphan',
    actor: { uid: 'super_admin_uid', role: 'super_admin', collegeId: 'nonexistent', emailVerified: true },
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Reject update or delete on immutable auditLogs',
    collection: 'auditLogs/log_01',
    actor: { uid: 'super_admin_uid', role: 'super_admin', collegeId: 'svce', emailVerified: true },
    operation: 'delete',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Reject unverified email spoofing super_admin privileges',
    collection: 'colleges/svce',
    actor: { uid: 'spoof_uid', role: 'student', collegeId: 'svce', emailVerified: false },
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
];
