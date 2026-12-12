# HomeNext Firestore Security Specification

## 1. Data Invariants
1. All user records live strictly under `/users/{userId}/...` where `userId` must match `request.auth.uid` and `request.auth.token.email_verified == true`.
2. Every document contains an `ownerId` field strictly equal to `request.auth.uid`, immutable after creation (`incoming().ownerId == existing().ownerId`).
3. Every document contains `createdAt` and `updatedAt` timestamps validated against `request.time`.
4. All string fields enforce explicit `.size()` boundaries matching `firebase-blueprint.json`; all numeric cost fields enforce `>= 0`; all bounded arrays enforce `.size()` ceilings (`items <= 40`, `messages <= 60`).
5. All document IDs (`userId`, `docId`, `recordId`, `checklistId`, `productId`, `quoteId`, `conversationId`) must match `^[a-zA-Z0-9_\\-]+$` and length `<= 128`.
6. Shadow fields are rejected via `keys().hasAll(...) && keys().hasOnly(...)` on `create` and `affectedKeys().hasOnly(...)` on `update`.

## 2. The "Dirty Dozen" Payloads (Expected PERMISSION_DENIED)
1. Unauthenticated read or write on `/users/{userId}/serviceHistory/{recordId}`.
2. Unverified email user (`email_verified: false`) attempting to write `/users/{userId}/private/profile`.
3. Cross-user read (`get` or `list`) by User B on User A's `/users/{userA}/serviceHistory`.
4. Identity spoofing on create: User A writes `/users/{userA}/serviceHistory/{id}` with `ownerId: "userB"`.
5. Ghost/shadow field injection on create: adding `isAdmin: true` or `verifiedDiscount: 50` to a `ProviderQuoteRecord`.
6. Ghost/shadow field injection on update: modifying `ownerId` or `createdAt` during an update.
7. Oversized ID poisoning: document ID longer than 128 chars or containing slashes/dots.
8. Oversized string DoS: `previousProblem` longer than 1000 chars.
9. Client timestamp forgery: setting `createdAt` or `updatedAt` to a past/future client timestamp instead of `request.time`.
10. Negative cost poisoning: setting `totalCost: -100` in `ProviderQuoteRecord` or `costPaid: -5` in `ServiceHistoryRecord`.
11. Unbounded list poisoning: sending `items` array with 41+ elements on `ChecklistRecord`.
12. Invalid enum value: setting `decisionState: "buy_now_forced"` on `ChecklistRecord` or `priceType: "verified_ai_guess"` on `ProviderQuoteRecord`.
