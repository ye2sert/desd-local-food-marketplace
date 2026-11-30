// Tests for the payment decision (T24). AI-assisted; reviewed by the team.
const test = require('node:test');
const assert = require('node:assert');
const { decidePayment, TEST_TOKENS } = require('./payment');

test('a normal token succeeds with a transaction ID', () => {
  const result = decidePayment(36.25, 'tok_visa_test');
  assert.strictEqual(result.paymentStatus, 'SUCCESS');
  assert.match(result.transactionId, /^TXN-\d+$/);
  assert.strictEqual(result.declineReason, null);
});

test('a payment with no token still succeeds (Sprint 2 behaviour)', () => {
  const result = decidePayment(25);
  assert.strictEqual(result.paymentStatus, 'SUCCESS');
});

test('the declined test token is declined', () => {
  const result = decidePayment(36.25, TEST_TOKENS.DECLINED);
  assert.strictEqual(result.paymentStatus, 'DECLINED');
  assert.strictEqual(result.declineReason, 'CARD_DECLINED');
  assert.strictEqual(result.transactionId, undefined);
});

test('a zero or missing amount is declined', () => {
  assert.strictEqual(decidePayment(0, 'tok_visa_test').declineReason, 'INVALID_AMOUNT');
  assert.strictEqual(decidePayment(undefined, 'tok_visa_test').paymentStatus, 'DECLINED');
});

test('the unavailable test token reports the service as unavailable', () => {
  const result = decidePayment(36.25, TEST_TOKENS.UNAVAILABLE);
  assert.strictEqual(result.paymentStatus, 'UNAVAILABLE');
});
