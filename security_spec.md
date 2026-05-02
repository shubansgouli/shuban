# Security Specification: Smart Health Record & Prescription Management System

## Data Invariants
1. A Medical Record must always be linked to a valid Patient UID.
2. Sharing Access must have a status from the allowed enum (pending, active, revoked).
3. Patients own their records; Doctors can only access records of patients who have explicitly granted them "active" status in AccessControl.
4. Reminder times must be valid 24h format strings.

## The "Dirty Dozen" Payloads (Red Team Tests)
1. **Identity Theft**: Attempt to create a record in User B's subcollection as User A.
2. **Privilege Escalation**: Attempt to update own role to 'admin' via client SDK.
3. **Unauthorized Access**: User B (Doctor) attempts to read User A's (Patient) records without an active sharing record.
4. **Stale Access**: User B (Doctor) attempts to read User A's records after status is changed to 'revoked'.
5. **Ghost Field Injection**: Adding `isVerified: true` to a profile update.
6. **ID Poisoning**: Using a 1MB string for a record ID.
7. **Cross-Tenant Write**: User A attempts to write to User B's reminders.
8. **Owner Spoofing**: Creating a record where `patientId` (inside data) is User B's ID, even if written to User A's path.
9. **Spam Reminders**: User A attempts to create 10,000 reminders (size check).
10. **Doctor Impersonation**: User A (Patient) attempts to sign a record as a Doctor.
11. **Negative Time**: Setting a negative or invalid timestamp for clinical notes.
12. **Record Hijacking**: Doctor A attempts to update a record they didn't create (unless edit permission is granted).

## Access Control Logic
- `isOwner(userId)`: `request.auth.uid == userId`
- `hasAccess(patientId, doctorId, type)`: 
  - Exists `access_controls/{id}` where `patientId == patientId`, `doctorId == request.auth.uid`, `status == 'active'` and `permissions == type` (or 'edit' covers 'view').
