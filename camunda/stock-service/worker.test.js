// AI was used in an assistive role in writing this code.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { checkStock } = require('./worker.js');

test('Rejects insufficient stock', () => {
  const result = checkStock([
    { productId: 'PRD-101', quantity: 999999 }
  ]);

  assert.equal(result.allInStock, false);
  assert.equal(result.stockAvailable, false);
  assert.equal(result.stockIssues[0].reason,
    'Insufficient stock');
});

test('Rejects invalid quantity', () => {
  const result = checkStock([
    { productId: 'PRD-101', quantity: 0 }
  ]);

  assert.equal(result.allInStock, false);
  assert.equal(result.stockIssues[0].reason,
    'Invalid quantity');
});

test('Rejects unavailable products', () => {
  const result = checkStock([
    { productId: 'UNKNOWN', quantity: 1 }
  ]);

  assert.equal(result.allInStock, false);
  assert.equal(result.stockIssues[0].reason,
    'Product unavailable or out of season');
});

// AI was used in an assistive role in writing this test.
test('rejects duplicate basket lines exceeding combined stock', () => {
  const result = checkStock([
    {
      productId: 'PRD-201',
      productName: 'Mature cheddar',
      quantity: 10
    },
    {
      productId: 'PRD-201',
      productName: 'Mature cheddar',
      quantity: 10
    }
  ]);

  assert.equal(result.allInStock, false);
  assert.equal(result.stockAvailable, false);
  assert.equal(result.stockIssues.length, 1);
  assert.equal(result.stockIssues[0].productId, 'PRD-201');
  assert.equal(result.stockIssues[0].requested, 20);
  assert.equal(result.stockIssues[0].available, 15);
  assert.equal(result.stockIssues[0].reason, 'Insufficient stock');
});

