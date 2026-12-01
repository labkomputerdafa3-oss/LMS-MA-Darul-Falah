# Security Specification: LMS MA Darul Falah

## 1. Data Invariants
1. **Identity & Privilege Invariant**: Non-admin users cannot self-assign `role: 'admin'` or `role: 'guru'` unless matched against an admin-created `roleInvites` record or bootstrapped admin email (`labkomputerdafa3@gmail.com` with `email_verified == true`).
2. **PII Isolation Invariant**: Email addresses and phone numbers are never stored in shared `teachers`, `students`, or `users` collections; they are isolated in `teacherContacts`, `studentContacts`, and `users/{uid}/private/info`, accessible only to owner or verified Admin.
3. **Referential & School Scope Invariant**: Every academic entity (`classes`, `subjects`, `materials`, `assignments`, `submissions`, `discussions`) belongs to `schoolId: 'ma-darul-falah'` and verifies referenced parent documents (`academicYears`, `classes`, `subjects`, `assignments`) exist on creation.
4. **Immutable Ownership & Temporal Integrity**: `createdAt`, `authorUid`, `teacherUid`, and `studentUid` cannot be forged or reassigned on creation/update; `createdAt == request.time` on create and `updatedAt == request.time` on create/update.
5. **Terminal State Locking on Submissions**: Once a submission reaches `status: 'Dinilai'`, the student can no longer overwrite `answerText` or `fileDataBase64`; only the assigned teacher (`teacherUid == request.auth.uid`) or Admin can modify grading fields.
6. **Volumetric Boundary Invariant**: All document IDs match `^[a-zA-Z0-9_\\-]+$` ($\le 128$ chars) and every string/binary field enforces strict `.size()` limits to prevent 1MB exhaustion or Denial-of-Wallet attacks.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Admin Privilege Escalation**: Student writes `/users/{uid}` with `role: 'admin'`. -> `PERMISSION_DENIED`.
2. **Self-Guru Privilege Escalation**: Uninvited user writes `/users/{uid}` with `role: 'guru'`. -> `PERMISSION_DENIED`.
3. **Shadow Field Injection**: User creates `/discussions/{id}` with extra ghost field `isPinnedBySystem: true`. -> `PERMISSION_DENIED`.
4. **Unverified Email Spoofing**: Request with `email == 'labkomputerdafa3@gmail.com'` and `email_verified == false`. -> `PERMISSION_DENIED`.
5. **PII Blanket Read**: Student attempts `list` or `get` on `/teacherContacts` or `/studentContacts`. -> `PERMISSION_DENIED`.
6. **Cross-Student Submission Snooping**: Student A attempts `get` or `list` on Student B's `/submissions/{subId}`. -> `PERMISSION_DENIED`.
7. **Forged Teacher Ownership**: Student creates `/materials/{id}` with `teacherUid: 'other_teacher_uid'`. -> `PERMISSION_DENIED`.
8. **Orphaned Assignment Creation**: Teacher creates `/assignments/{id}` referencing nonexistent `subjectId`. -> `PERMISSION_DENIED`.
9. **Terminal Grade Tampering**: Student updates `/submissions/{id}` when `status == 'Dinilai'` or attempts to change `score` from `70` to `100`. -> `PERMISSION_DENIED`.
10. **ID Poisoning Attack**: Malicious client attempts write to `/materials/${'x'.repeat(200)}`. -> `PERMISSION_DENIED`.
11. **Value Poisoning / Type Mismatch**: Malicious client updates `score` on `/submissions/{id}` to a string `"100"`. -> `PERMISSION_DENIED`.
12. **Client-Foraged Timestamp**: Client attempts create with backdated `createdAt` instead of `request.time`. -> `PERMISSION_DENIED`.
