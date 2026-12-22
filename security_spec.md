# Quantum's Elite Fleet — Firestore Security Specification

## 1. Data Invariants & Access Matrix
- **`/users/{userId}`**:
  - Private owner-only cloud save (`request.auth.uid == userId`).
  - Zero cross-user reads or lists (`allow list: if false`).
  - No PII (`email`, `phone`, `photoURL`) stored.
  - Strict field allowlist (`hasOnly`), bounded numbers (`rank` 1..99, `upgradePoints` 0..999, `xp` >= 0, `highScore` 0..10000000), bounded arrays (`clearedSectors.size() <= 8`, `unlockedMedals.size() <= 20`, `matchHistory.size() <= 14`), `uid` immutable and equal to `userId`, `updatedAt == request.time`.
- **`/leaderboard_standard/{userId}`**, **`/leaderboard_endless/{userId}`**, **`/leaderboard_daily/{userId}`**:
  - Publicly browsable competitive standings where `resource.data.isPublic == true` (zero PII).
  - Writes strictly require verified authenticated owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
  - Document `uid` must equal `userId` and remain immutable on update.
  - Document `mode` must match the collection (`standard`, `endless`, or `daily`) and remain immutable on update.
  - `score` bounded `0..10000000`, `rating` bounded `0..9999`, `callsign` 1..28 chars, `grade` in `['S+', 'S', 'A', 'B', 'C']`, `skillTier` in `['cadet', 'commander', 'admiral', 'apex']`, `updatedAt == request.time`.
- **Default Fallback**: Deny all unmatched paths (`allow read, write: if false;`).

## 2. Adversarial "Dirty Dozen" Payloads Tested
1. Unauthenticated write to `/users/victim` → DENIED.
2. Authenticated User A reading/listing `/users/userB` → DENIED.
3. Authenticated User A creating `/leaderboard_standard/userB` (impersonation) → DENIED.
4. Extra unapproved field injection (`isAdmin: true`, `email: "a@b.c"`) on `/users/{uid}` or `/leaderboard_standard/{uid}` → DENIED by `hasOnly(...)`.
5. Negative or absurd score (`score: -50` or `score: 999999999`) → DENIED.
6. Wrong `mode` string in `/leaderboard_daily/{uid}` (`mode: "standard"`) → DENIED.
7. Oversized `callsign` (> 28 chars) or empty `callsign` (`""`) → DENIED.
8. Oversized `matchHistory` array (> 14 items) or `clearedSectors` (> 8 items) → DENIED.
9. Client-forged `updatedAt` timestamp (not `request.time`) → DENIED.
10. Invalid `grade` (`"SSS"`) or invalid `skillTier` (`"godmode"`) → DENIED.
11. Unverified email account writing to leaderboard → DENIED.
12. Path traversal / bad document ID (`"../admin"`) on single-document ops → DENIED by `isValidId()`.
