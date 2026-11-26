# Security Specification — SVCE Bus Tracker (Stage 1)

## 1. Data Invariants

1. **Zero Self-Promotion**: No user can create or update their `users/{uid}` profile with `role` set to `driver`, `college_admin`, or `super_admin` (except the explicitly bootstrapped platform super-admin email with `email_verified == true`). Public registration strictly enforces `role == 'student'`.
2. **Tenant Isolation (`collegeId`)**: Every tenant-owned record (`buses`, `drivers`, `routes`, `stops`, `trips`, `liveLocations`, `announcements`, `roleRequests`, `auditLogs`) carries a validated `collegeId` that exists in `/colleges/{collegeId}`. Students, drivers, and college administrators can only read or mutate data belonging to their own `collegeId`.
3. **PII Isolation**: User documents (`users/{uid}`) contain `email` and `phone` and are readable only by the profile owner, a verified `college_admin` of the same `collegeId`, or `super_admin`. Never readable by arbitrary signed-in users.
4. **GPS Integrity**: Students and unauthorized users can never write to `liveLocations/{busId}`. Only the verified active `driverId` assigned to an `in_progress` / `boarding` / `delayed` trip in the same `collegeId` (or an admin) can write telemetry.
5. **Terminal State & Immutability**: `createdAt`, `uid`, `collegeId` (once set on operational docs), and `auditLogs` entries are immutable. Completed/cancelled trips cannot be mutated by drivers.
6. **Temporal Integrity**: All `createdAt` and `updatedAt` fields must equal `request.time`.

## 2. The "Dirty Dozen" Attack Payloads

1. **Privilege Escalation on Registration**: `POST /users/{uid}` with `{ role: "super_admin", collegeId: "svce", ... }` by a regular user -> **PERMISSION_DENIED**.
2. **Self-Role Update Attack**: `PATCH /users/{uid}` changing `role` from `"student"` to `"college_admin"` -> **PERMISSION_DENIED**.
3. **Shadow Field Injection**: `POST /users/{uid}` adding `{ isVerifiedAdmin: true }` ghost field -> **PERMISSION_DENIED** via `hasOnly`.
4. **Cross-Tenant Bus Read**: Student with `collegeId: "svce"` attempting `GET /buses/other_college_bus` where `collegeId: "college_b"` -> **PERMISSION_DENIED**.
5. **Cross-Tenant Admin Write**: `college_admin` of `"svce"` attempting to create an announcement with `collegeId: "college_b"` -> **PERMISSION_DENIED**.
6. **Student GPS Spoofing**: Student attempting `PUT /liveLocations/bus_01` with fake coordinates -> **PERMISSION_DENIED**.
7. **PII Scraping (`users` list/get)**: Student attempting `GET /users/another_student_uid` or listing all users -> **PERMISSION_DENIED**.
8. **Path ID Poisoning**: Creating `/colleges/invalid$$id!!withspaces` or 1.5KB ID string -> **PERMISSION_DENIED** via `isValidId()`.
9. **Client Timestamp Forgery**: Creating a document with `createdAt` in the past/future instead of `request.time` -> **PERMISSION_DENIED**.
10. **Orphaned College Reference**: Creating a `roleRequest` or `announcement` pointing to a non-existent `collegeId` -> **PERMISSION_DENIED** via `exists()`.
11. **Audit Log Tampering**: Any user or admin attempting `UPDATE` or `DELETE` on `/auditLogs/{logId}` -> **PERMISSION_DENIED**.
12. **Unverified Email Spoofing**: Token claiming super-admin email with `email_verified: false` -> **PERMISSION_DENIED**.
