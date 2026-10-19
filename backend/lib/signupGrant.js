import { DEFAULT_FREE_TOKEN_GRANT } from './tokenCredits.js';

// Used in one atomic findOneAndUpdate with an unexpired, unconsumed code.
export const signupVerificationUpdate = () => [
    {
        $set: {
            emailVerifiedAt: new Date(),
            tokenBalance: {
                $add: [
                    { $ifNull: ['$tokenBalance', 0] },
                    { $cond: [{ $eq: ['$freeTokenGrantPending', true] }, DEFAULT_FREE_TOKEN_GRANT, 0] },
                ],
            },
            freeTokensActivatedAt: {
                $cond: [{ $eq: ['$freeTokenGrantPending', true] }, new Date(), '$freeTokensActivatedAt'],
            },
            freeTokenGrantPending: false,
        },
    },
    { $unset: ['emailVerificationHash', 'emailVerificationExpires'] },
];
