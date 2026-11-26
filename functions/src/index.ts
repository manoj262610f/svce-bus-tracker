import * as admin from 'firebase-admin';
import { onCall, HttpsError } from 'firebase-functions/v2/https';

admin.initializeApp();

const db = admin.firestore();

type PrivilegedRole = 'driver' | 'college_admin';

interface ApproveRolePayload {
  requestId: string;
  decision: 'approved' | 'rejected';
}

/**
 * Trusted server-side role elevation callable.
 * Verifies caller privileges from Firestore (and optional custom claims),
 * updates the target user's role atomically, and writes an immutable audit log.
 */
export const reviewRoleRequest = onCall<ApproveRolePayload>(async (request) => {
  if (!request.auth || !request.auth.token.email_verified) {
    throw new HttpsError('unauthenticated', 'Verified authentication is required.');
  }

  const { requestId, decision } = request.data;
  if (!requestId || (decision !== 'approved' && decision !== 'rejected')) {
    throw new HttpsError('invalid-argument', 'Valid requestId and decision are required.');
  }

  const callerSnap = await db.collection('users').doc(request.auth.uid).get();
  if (!callerSnap.exists) {
    throw new HttpsError('permission-denied', 'Caller profile not found.');
  }
  const caller = callerSnap.data()!;
  if (caller.status !== 'active') {
    throw new HttpsError('permission-denied', 'Caller account is not active.');
  }

  const reqRef = db.collection('roleRequests').doc(requestId);
  const reqSnap = await reqRef.get();
  if (!reqSnap.exists) {
    throw new HttpsError('not-found', 'Role request not found.');
  }

  const roleReq = reqSnap.data()!;
  if (roleReq.status !== 'pending') {
    throw new HttpsError('failed-precondition', 'Role request has already been processed.');
  }

  const requestedRole = roleReq.requestedRole as PrivilegedRole;
  const isSuperAdmin = caller.role === 'super_admin';
  const isCollegeAdminForTenant =
    caller.role === 'college_admin' && caller.collegeId === roleReq.collegeId;

  if (requestedRole === 'college_admin' && !isSuperAdmin) {
    throw new HttpsError(
      'permission-denied',
      'Only a platform super-admin can approve college administrator accounts.',
    );
  }

  if (requestedRole === 'driver' && !isSuperAdmin && !isCollegeAdminForTenant) {
    throw new HttpsError(
      'permission-denied',
      'Only a college administrator of this tenant or super-admin can approve drivers.',
    );
  }

  const now = admin.firestore.FieldValue.serverTimestamp();
  const batch = db.batch();

  batch.update(reqRef, {
    status: decision,
    reviewedBy: request.auth.uid,
    reviewedAt: now,
  });

  if (decision === 'approved') {
    const userRef = db.collection('users').doc(roleReq.userId);
    batch.update(userRef, {
      role: requestedRole,
      updatedAt: now,
    });

    if (requestedRole === 'driver') {
      const driverRef = db.collection('drivers').doc(roleReq.userId);
      batch.set(
        driverRef,
        {
          collegeId: roleReq.collegeId,
          userId: roleReq.userId,
          name: roleReq.userName,
          employeeId: roleReq.employeeOrLicenseId,
          availability: 'available',
          createdAt: now,
          updatedAt: now,
        },
        { merge: true },
      );
    }

    await admin.auth().setCustomUserClaims(roleReq.userId, {
      role: requestedRole,
      collegeId: roleReq.collegeId,
    });
  }

  const auditRef = db.collection('auditLogs').doc();
  batch.set(auditRef, {
    collegeId: roleReq.collegeId,
    actorId: request.auth.uid,
    actorRole: caller.role,
    action: `ROLE_REQUEST_${decision.toUpperCase()}`,
    targetCollection: 'roleRequests',
    targetId: requestId,
    summary: `${decision} ${requestedRole} access for ${roleReq.userEmail}`,
    createdAt: now,
  });

  await batch.commit();
  return { ok: true, requestId, decision };
});
