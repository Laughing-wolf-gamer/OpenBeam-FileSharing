import { test } from 'node:test';
import assert from 'node:assert/strict';
import User from '../models/user.model.js';
import { signupVerificationUpdate } from '../lib/signupGrant.js';
import { DEFAULT_FREE_TOKEN_GRANT } from '../lib/tokenCredits.js';

test('new users have no spendable free tokens before verification', () => {
    const user = new User({ name:'Test', email:'test@example.com', freeTokenGrantPending:true });
    assert.equal(user.tokenBalance, 0);
    assert.equal(user.emailVerifiedAt, null);
    assert.equal(user.freeTokensActivatedAt, null);
});

// Evaluate the small Mongo expression subset used by the grant to exercise
// new users, existing balances, and replay eligibility without a live database.
function evaluate(value, doc) {
    if (typeof value === 'string' && value.startsWith('$')) return doc[value.slice(1)];
    if (!value || typeof value !== 'object' || value instanceof Date) return value;
    const [[op, args]] = Object.entries(value);
    if (op === '$eq') return evaluate(args[0], doc) === evaluate(args[1], doc);
    if (op === '$ifNull') return evaluate(args[0], doc) ?? evaluate(args[1], doc);
    if (op === '$add') return args.reduce((sum, arg) => sum + evaluate(arg, doc), 0);
    if (op === '$cond') return evaluate(args[0], doc) ? evaluate(args[1], doc) : evaluate(args[2], doc);
    throw new Error(`Unexpected operator ${op}`);
}
function applyGrant(doc) {
    const pipeline = signupVerificationUpdate();
    const next = { ...doc };
    for (const [key, value] of Object.entries(pipeline[0].$set)) next[key] = evaluate(value, doc);
    for (const key of pipeline[1].$unset) delete next[key];
    return next;
}
test('grant preserves purchased credits and consumes verification secrets', () => {
    const user = applyGrant({ tokenBalance:75, freeTokenGrantPending:true, emailVerificationHash:'secret', emailVerificationExpires:new Date() });
    assert.equal(user.tokenBalance, 75 + DEFAULT_FREE_TOKEN_GRANT);
    assert.equal(user.freeTokenGrantPending, false);
    assert.ok(user.emailVerifiedAt instanceof Date);
    assert.equal(user.emailVerificationHash, undefined);
    assert.equal(applyGrant(user).tokenBalance, user.tokenBalance);
});
test('legacy users keep their balances and do not receive a second grant', () => {
    assert.equal(applyGrant({ tokenBalance:300 }).tokenBalance, 300);
    assert.equal(new User({ tokenBalance:300 }).freeTokenGrantPending, false);
});
