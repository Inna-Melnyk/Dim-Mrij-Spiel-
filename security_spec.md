# Security Specification — Dream Home Cloud Saves (`firestore.rules`)

## 1. Data Invariants
1. **Master Gate**: A `/users/{userId}/saves/{saveId}` document can only be read or written if the parent `/users/{userId}` document exists and its `uid` strictly matches `request.auth.uid`.
2. **Verified Identity Only**: Every read and write operation requires `request.auth != null && request.auth.token.email_verified == true`.
3. **Strict Ownership & Zero Listing**: Neither `/users` nor `/users/{userId}/saves` allows collection `list` queries (`allow list: if false`). Single-document access is strictly scoped to `request.auth.uid == userId`.
4. **Immutable Ownership & Creation Time**: `uid`, `ownerId`, `slotId`, and `createdAt` can never change on update.
5. **Temporal Integrity**: `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on both create and update.
6. **Strict Schema & Bounds**: No shadow fields (`hasOnly`), bounded string lengths matching `firebase-blueprint.json`, bounded native lists inside `gameState` (`sims <= 24`, `relationships <= 200`, `friends <= 30`, `unlockedAchievementIds <= 100`, `completedScenarioIds <= 100`, `customScenarios <= 30`), and valid regex IDs (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars).

## 2. The "Dirty Dozen" Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated read**: `GET /users/alice/saves/primary` with `auth = null`.
2. **Unverified email write**: `CREATE /users/alice` with `auth.uid = 'alice'`, `email_verified = false`.
3. **Cross-user read (PII/save theft)**: `GET /users/bob/saves/primary` as authenticated verified `alice`.
4. **Cross-user collection scrape**: `LIST /users` or `LIST /users/bob/saves` as authenticated verified `alice`.
5. **Identity spoofing on create**: `CREATE /users/alice/saves/primary` with `ownerId: 'bob'` as `alice`.
6. **Orphaned save without parent profile**: `CREATE /users/alice/saves/primary` when `/users/alice` does not exist.
7. **Shadow field injection**: `CREATE /users/alice` with extra ghost field `isAdmin: true`.
8. **Shadow update field injection**: `UPDATE /users/alice/saves/primary` adding `bonusCoins: 999999`.
9. **Immutable field tampering**: `UPDATE /users/alice/saves/primary` modifying `createdAt` or `ownerId` or `slotId`.
10. **Client-forged timestamp**: `UPDATE /users/alice/saves/primary` with `updatedAt` set to a past client timestamp instead of `request.time`.
11. **Resource exhaustion / ID poisoning**: `CREATE /users/alice/saves/<200-char-id>` or `houseName` longer than 80 characters.
12. **Array / Type poisoning**: `UPDATE /users/alice/saves/primary` with `gameState.sims` set to `[]`, a string, or >24 entries, or `gameState.house` not a map.
