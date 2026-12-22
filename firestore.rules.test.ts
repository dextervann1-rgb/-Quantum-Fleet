/**
 * Quantum's Elite Fleet — Firestore Rules Security Test Specification
 * Maps every collection invariant and Dirty Dozen adversarial payload to expected ALLOW/DENY outcomes.
 */

export interface SecurityRuleTestCase {
  name: string;
  collection: 'users' | 'leaderboard_standard' | 'leaderboard_endless' | 'leaderboard_daily';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  authUid: string | null;
  emailVerified?: boolean;
  docId: string;
  expected: 'ALLOW' | 'DENY';
  rationale: string;
}

export const FIRESTORE_SECURITY_TEST_CASES: SecurityRuleTestCase[] = [
  {
    name: 'Owner reads own private profile',
    collection: 'users',
    operation: 'get',
    authUid: 'user_alpha',
    emailVerified: true,
    docId: 'user_alpha',
    expected: 'ALLOW',
    rationale: 'request.auth.uid == userId and valid ID format.',
  },
  {
    name: 'Other user cannot read victim private profile',
    collection: 'users',
    operation: 'get',
    authUid: 'user_beta',
    emailVerified: true,
    docId: 'user_alpha',
    expected: 'DENY',
    rationale: 'Private user profiles are strictly owner-only.',
  },
  {
    name: 'Users collection cannot be listed',
    collection: 'users',
    operation: 'list',
    authUid: 'user_alpha',
    emailVerified: true,
    docId: '*',
    expected: 'DENY',
    rationale: 'allow list: if false prevents user enumeration.',
  },
  {
    name: 'Public leaderboard entries with isPublic == true can be listed',
    collection: 'leaderboard_standard',
    operation: 'list',
    authUid: null,
    docId: '*',
    expected: 'ALLOW',
    rationale: 'Public leaderboard contains zero PII and is gated by resource.data.isPublic == true.',
  },
  {
    name: 'Verified owner creates valid leaderboard entry',
    collection: 'leaderboard_standard',
    operation: 'create',
    authUid: 'user_alpha',
    emailVerified: true,
    docId: 'user_alpha',
    expected: 'ALLOW',
    rationale: 'Matches owner UID, verified email, valid mode/grade/bounds, and server request.time.',
  },
  {
    name: 'User cannot spoof another user leaderboard entry',
    collection: 'leaderboard_standard',
    operation: 'create',
    authUid: 'user_beta',
    emailVerified: true,
    docId: 'user_alpha',
    expected: 'DENY',
    rationale: 'isOwner(userId) blocks impersonation.',
  },
  {
    name: 'Unverified user cannot write leaderboard entry',
    collection: 'leaderboard_endless',
    operation: 'create',
    authUid: 'user_alpha',
    emailVerified: false,
    docId: 'user_alpha',
    expected: 'DENY',
    rationale: 'isVerifiedUser() requires verified email token.',
  },
  {
    name: 'Extra field injection on user profile is rejected',
    collection: 'users',
    operation: 'update',
    authUid: 'user_alpha',
    emailVerified: true,
    docId: 'user_alpha',
    expected: 'DENY',
    rationale: 'data.keys().hasOnly(...) rejects unapproved fields like role/isAdmin/email.',
  },
  {
    name: 'Out-of-range score injection on leaderboard is rejected',
    collection: 'leaderboard_daily',
    operation: 'create',
    authUid: 'user_alpha',
    emailVerified: true,
    docId: 'user_alpha',
    expected: 'DENY',
    rationale: 'isBoundedInt(data.score, 0, 10000000) blocks negative or forged astronomical scores.',
  },
];
