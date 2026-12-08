# Security Specification: AI ADVENTURE & VIRTUAL LAB 3D

## 1. Data Invariants
1. **Default Deny**: All unmatched Firestore paths are strictly denied (`allow read, write: if false;`).
2. **Owner-Isolated Profiles & Subcollections**: A student or teacher can only read/write their own `/users/{userId}` document and subcollections (`notebooks`, `projects`, `certificates`), unless verified as an authorized Admin.
3. **No Privilege Escalation**: Users creating `/users/{userId}` must have `role == 'student'` (or immutable role on update), preventing self-promotion to `admin`.
4. **Teacher Classroom Ownership**: A teacher can create a `/classrooms/{classroomId}` only when `teacherId == request.auth.uid`, and can read/write `/classrooms/{classroomId}/members/{memberId}` only when verified via parent `get()` that `teacherId == request.auth.uid` (Master Gate).
5. **Strict Payload & Path Validation**: Every document ID path variable on single-doc operations uses `isValidId()`, every string enforces `.size()` limits matching `firebase-blueprint.json`, and every `create`/`update` enforces `hasAll` / `hasOnly` / `affectedKeys().hasOnly()`.
6. **Child Privacy Protection**: No PII (email, phone, address, national ID, biometrics) is stored in shared collections or exposed to non-owners.
7. **Terminal Certificate Immutability**: Once a certificate is issued under `/users/{userId}/certificates/{certId}`, it cannot be modified by non-admins.
8. **Verified Email Gate**: All authenticated Firestore writes require `request.auth.token.email_verified == true`.

## 2. The Dirty Dozen Adversarial Payloads
1. **Shadow Field Injection on Profile**: Creating `/users/{uid}` with an extra field `isAdmin: true` -> MUST FAIL (`hasOnly`).
2. **Role Self-Escalation on Create**: Creating `/users/{uid}` with `role: "admin"` -> MUST FAIL (`role == 'student'`).
3. **Role Escalation on Update**: Updating `/users/{uid}` changing `role` from `"student"` to `"admin"` -> MUST FAIL (`affectedKeys().hasOnly`).
4. **Cross-User Profile Read (PII/Data Leak)**: User B reading `/users/{userA}` -> MUST FAIL (`isOwner`).
5. **Cross-User Notebook Write**: User B writing `/users/{userA}/notebooks/n1` -> MUST FAIL (`isOwner` + `ownerId == request.auth.uid`).
6. **ID Poisoning (1.5KB ID)**: Creating `/users/{uid}/notebooks/{1500_char_id}` -> MUST FAIL (`isValidId`).
7. **String Size Overflow (Denial of Wallet)**: Updating notebook `observations` with 50,000 characters -> MUST FAIL (`size() <= 1500`).
8. **Forged Owner UID**: Creating project under `/users/{uid}/projects/p1` with `ownerId: "other_uid"` -> MUST FAIL (`ownerId == request.auth.uid`).
9. **Classroom Hijack**: Teacher B updating `/classrooms/{classA}` owned by Teacher A -> MUST FAIL (`existing().teacherId == request.auth.uid`).
10. **Orphan/Unauthorized Classroom Member Write**: User B inserting into `/classrooms/{classA}/members/m1` -> MUST FAIL (Master Gate `get()` parent `teacherId`).
11. **Certificate Tampering**: Student updating `scorePercent` on an issued `/users/{uid}/certificates/c1` -> MUST FAIL (Terminal lock: `allow update: if isAdmin()`).
12. **Unverified Admin Email Spoof**: Request with admin email but `email_verified: false` -> MUST FAIL (`email_verified == true`).
