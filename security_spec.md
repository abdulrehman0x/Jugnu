# Security Specification: Jugnu (جُگنو)

## 1. Data Invariants
1. Default-deny catch-all at root of `match /databases/{database}/documents`: all unlisted paths are denied (`allow read, write: if false;`).
2. PII Isolation & Email Integrity: User email and provider info live strictly in `/users/{userId}/private/account`, readable and writable only by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`), and `email` must match a valid email pattern and the authenticated token email.
3. Learning Progress Isolation: `/users/{userId}/progress/main` is readable and writable only by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`), and strictly bound to `docId == 'account'` or `docId == 'main'`.
4. Immutable Fields: `uid` and `createdAt` must never change after creation; `createdAt` and `updatedAt` must equal `request.time` on creation, and `updatedAt == request.time` on update.
5. Strict Key & Boundary Guards: Both collections require exact allowed/required keys (`hasAll` + `hasOnly`), bounded string lengths, bounded list sizes (`completedLessons.size() <= 36`, `unlockedStickers.size() <= 12`), bounded map sizes (`lessonCrowns.size() <= 36`, `fsrsCards.size() <= 200`), bounded counters (`streakFreezes` 0..5, `bestStreakDays >= streakDays`, `streakDays` 0..3650, `mohars` 0..1000000), and regex-validated IDs (`isValidId`).
6. No `list` queries needed on user subcollections (`allow list: if false;`) — single-document `get` only.
7. Public Non-PII Leaderboard (`/leaderboard/{userId}`): Stores only `uid`, `displayName` (explicitly rejecting `@` so emails can never leak publicly), `dialect`, `learningGoal`, `mohars`, `streakDays`, `lastActiveDate`, `completedLessonsCount`, `createdAt`, `updatedAt`.
8. Cross-Document Integrity & Query Cap: `list` on `/leaderboard` is strictly bounded to `request.query.limit <= 10` and requires `resource.data.mohars >= 0 || resource.data.streakDays >= 0`. Writes to `/leaderboard/{userId}` require `isOwner(userId)` AND cross-check via `existsAfter`/`getAfter` that `mohars`, `streakDays`, `completedLessonsCount`, `dialect`, and `learningGoal` match `/users/{userId}/progress/main`.
9. Activity Date Integrity: `lastActiveDate`, `lastLessonDate`, `lastReviewDate`, and `lastWordCheckInDate` must be empty string `""` (for brand-new zeroed progress) or strict `YYYY-MM-DD`.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Fail with PERMISSION_DENIED)
1. Unauthenticated read of `/users/u1/private/account`.
2. Cross-user read (`uid = u2`) of `/users/u1/progress/main`.
3. Unverified email write (`email_verified: false`) to `/users/u1/private/account` or `/leaderboard/u1`.
4. Spoofed `uid` field (`data.uid == "u2"`) or forged `email` (`data.email != auth.token.email`) written into `/users/u1/private/account` or `/leaderboard/u1`.
5. Ghost/shadow field (`isAdmin: true`, `email: "a@b.com"`, or `role: "admin"`) added to `/users/u1/private/account` or `/leaderboard/u1`.
6. Client-forged `createdAt` timestamp (not `request.time`) on create.
7. Mutating `createdAt` or `uid` on update of `/users/u1/progress/main` or `/leaderboard/u1`.
8. Oversized `displayName` (> 80 chars), email address in public leaderboard `displayName` (`"ali@gmail.com"`), or invalid `userId` path (> 128 chars or special chars).
9. Invalid `dialect` enum (`"hindi"`), invalid `scaffolding` (`99`), or `bestStreakDays < streakDays`.
10. Unbounded array injection (`completedLessons` with 37+ entries, `unlockedStickers` with 13+ entries, or non-string first element `[123]`).
11. Desynchronized or tampered leaderboard write (`leaderboard/u1` claiming `mohars: 999999` while `progress/main` has `0`), or negative/oversized `mohars` (`-100` or `99999999`) or `streakDays` (`-1` or `5000`).
12. `list` collection scrape on `/users/u1/private` or `/users/u1/progress`, unbounded `list` (> 10 docs) on `/leaderboard`, or writing to arbitrary docId `/users/u1/progress/arbitrary`.
