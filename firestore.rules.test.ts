/**
 * Security Rule Verification Suite for HomeNext
 * Documents and verifies the "Dirty Dozen" adversarial payloads against firestore.rules.
 */

export const DIRTY_DOZEN_PAYLOADS = [
  {
    name: '1. Unauthenticated write to serviceHistory',
    auth: null,
    path: '/users/userA/serviceHistory/rec1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Unverified email user writing profile',
    auth: { uid: 'userA', token: { email_verified: false } },
    path: '/users/userA/private/profile',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Cross-user list query on serviceHistory',
    auth: { uid: 'userB', token: { email_verified: true } },
    path: '/users/userA/serviceHistory',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Identity spoofing ownerId mismatch on create',
    auth: { uid: 'userA', token: { email_verified: true } },
    path: '/users/userA/serviceHistory/rec1',
    payload: { ownerId: 'userB', category: 'Plumbing' },
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Shadow field injection (isAdmin: true) on providerQuote create',
    auth: { uid: 'userA', token: { email_verified: true } },
    path: '/users/userA/providerQuotes/q1',
    payload: { ownerId: 'userA', providerName: 'Test', isAdmin: true },
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Immutable ownerId mutation on update',
    auth: { uid: 'userA', token: { email_verified: true } },
    path: '/users/userA/serviceHistory/rec1',
    payload: { ownerId: 'userB' },
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Oversized / invalid document ID poisoning',
    auth: { uid: 'userA', token: { email_verified: true } },
    path: '/users/userA/checklists/' + 'a'.repeat(200),
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Oversized string DoS on previousProblem',
    auth: { uid: 'userA', token: { email_verified: true } },
    path: '/users/userA/serviceHistory/rec1',
    payload: { ownerId: 'userA', previousProblem: 'x'.repeat(1200) },
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Client timestamp forgery on createdAt',
    auth: { uid: 'userA', token: { email_verified: true } },
    path: '/users/userA/ownedProducts/p1',
    payload: { ownerId: 'userA', createdAt: '2020-01-01T00:00:00Z' },
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Negative cost poisoning on providerQuote',
    auth: { uid: 'userA', token: { email_verified: true } },
    path: '/users/userA/providerQuotes/q1',
    payload: { ownerId: 'userA', totalCost: -100 },
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Unbounded checklist items array (>40 items)',
    auth: { uid: 'userA', token: { email_verified: true } },
    path: '/users/userA/checklists/c1',
    payload: { ownerId: 'userA', items: Array.from({ length: 45 }, (_, i) => ({ id: String(i) })) },
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Invalid decisionState enum value',
    auth: { uid: 'userA', token: { email_verified: true } },
    path: '/users/userA/checklists/c1',
    payload: { ownerId: 'userA', decisionState: 'forced_booking' },
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
];
