# Security Specification: Chaah & Shahmukhi

## 1. Data Invariants
1. Default-deny catch-all at root of `match /databases/{database}/documents`: all unlisted paths are denied (`allow read, write: if false;`).
2. PII Isolation: User email and provider info live strictly in `/users/{userId}/private/account`, readable and writable only by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
3. Learning Progress Isolation: `/users/{userId}/progress/main` is readable and writable only by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`), and strictly bound to `docId == 'account'` or `docId == 'main'`.
4. Immutable Fields: `uid` and `createdAt` must never change after creation; `createdAt` and `updatedAt` must equal `request.time` on creation, and `updatedAt == request.time` on update.
5. Strict Key & Boundary Guards: Both collections require exact allowed/required keys (`hasAll` + `hasOnly`), bounded string lengths, bounded list sizes (`completedLessons.size() <= 50`, `unlockedStickers.size() <= 30`), bounded map sizes (`lessonCrowns.size() <= 50`, `fsrsCards.size() <= 200`), bounded counters (`streakFreezes` 0..20, `bestStreakDays` 0..10000), and regex-validated IDs (`isValidId`).
6. No `list` queries needed on user subcollections (`allow list: if false;`) — single-document `get` only.
7. Public Non-PII Leaderboard (`/leaderboard/{userId}`): Stores only `uid`, `displayName`, `dialect`, `learningGoal`, `mohars`, `streakDays`, `lastActiveDate`, `completedLessonsCount`, `createdAt`, `updatedAt`. Never contains email or private account metadata.
8. Query Cap: `list` on `/leaderboard` is strictly bounded to `request.query.limit <= 10` and requires `resource.data.mohars >= 0 || resource.data.streakDays >= 0`. Writes are restricted strictly to the verified owner (`isOwner(userId)`).
9. Activity Date Integrity: `lastActiveDate`, `lastLessonDate`, `lastReviewDate`, and `lastWordCheckInDate` must be empty string `""` (for brand-new zeroed progress) or strict `YYYY-MM-DD`.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Fail with PERMISSION_DENIED)
1. Unauthenticated read of `/users/u1/private/account`.
2. Cross-user read (`uid = u2`) of `/users/u1/progress/main`.
3. Unverified email write (`email_verified: false`) to `/users/u1/private/account` or `/leaderboard/u1`.
4. Spoofed `uid` field (`data.uid == "u2"`) written into `/users/u1/progress/main` or `/leaderboard/u1`.
5. Ghost/shadow field (`isAdmin: true`, `email: "a@b.com"`, or `role: "admin"`) added to `/users/u1/private/account` or `/leaderboard/u1`.
6. Client-forged `createdAt` timestamp (not `request.time`) on create.
7. Mutating `createdAt` or `uid` on update of `/users/u1/progress/main` or `/leaderboard/u1`.
8. Oversized `displayName` (> 80 chars) or invalid `userId` path (> 128 chars or special chars).
9. Invalid `dialect` enum (`"hindi"`) or invalid `scaffolding` (`99`).
10. Unbounded array injection (`completedLessons` with 51+ entries or non-string first element `[123]`).
11. Unbounded map injection (`fsrsCards` with > 200 keys) or negative/oversized `mohars` (`-100` or `99999999`) or `streakDays` (`-1` or `20000`).
12. `list` collection scrape on `/users/u1/private` or `/users/u1/progress`, unbounded `list` (> 10 docs) on `/leaderboard`, or writing to arbitrary docId `/users/u1/progress/arbitrary`.

