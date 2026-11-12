import test from 'node:test';
import assert from 'node:assert/strict';
import { minorToMajor, receiptDetails } from './recharge.js';
import { grantPaymentTokens } from './paymentTokenGrant.js';
import User from '../models/user.model.js';

test('provider prices convert using currency minor units', () => {
    assert.equal(minorToMajor(999, 'INR'), 9.99);
    assert.equal(minorToMajor(999, 'JPY'), 999);
});
test('receipt does not invent a final total from a configured base price', () => {
    const order = { orderId: 'test', planId: 'plan', amount: 999, currency: 'INR', tokenAmount: 100, meta: {} };
    assert.equal(receiptDetails(order).value, undefined);
    assert.equal(receiptDetails({ ...order, meta: { paidPayload: { total_amount: 1200, currency: 'INR' } } }).value, 12);
});
test('concurrent payment grants atomically credit one reference once', async () => {
    const original = User.updateOne;
    const seen = new Set();
    let balance = 0;
    User.updateOne = async (filter, update) => {
        assert.equal(filter.creditedPaymentReferences.$ne, update.$addToSet.creditedPaymentReferences);
        const key = filter.creditedPaymentReferences.$ne;
        if (!seen.has(key)) { seen.add(key); balance += update.$inc.tokenBalance; }
        return { matchedCount: 1 };
    };
    try {
        await Promise.all([grantPaymentTokens('user', 100, 'order'), grantPaymentTokens('user', 100, 'order')]);
        assert.equal(balance, 100);
    } finally { User.updateOne = original; }
});
