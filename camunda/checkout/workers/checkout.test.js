// Tests for the checkout logic. AI-assisted; reviewed by the team.
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const {
  listProducts,
  completeItems,
  identifyProducers,
  determineDelivery,
  stockIssueMessages,
  FALLBACK_DELIVERY,
} = require('./checkout');
// The real stock check, so the messages are tested against what it actually returns.
const { checkStock } = require('../../stock-service/worker');

const shared = (file) => require(path.join(__dirname, '..', '..', 'shared', file));
const basket = require(path.join(__dirname, '..', 'test-data', 'sample-basket.json'));
const atReview = require(path.join(__dirname, '..', 'test-data', 'review-order-variables.json'));
const producers = shared('producers.json');
const products = shared('products.json');
const stock = shared('stock.json');

// What the browse and amend forms send: only the product and the quantity.
const fromForm = (items) => items.map(({ productId, quantity }) => ({ productId, quantity }));

test('the product list shows every product with its producer, price and stock left', () => {
  const list = listProducts(products, producers, stock);
  assert.deepStrictEqual(list.map((p) => p.productId), Object.keys(products));
  assert.deepStrictEqual(list.find((p) => p.productId === 'PRD-102'), {
    productId: 'PRD-102',
    productName: 'Free-range eggs (12)',
    category: 'Eggs',
    producerId: 'PROD-01',
    producerName: 'Hollybush Farm',
    unitPrice: 4.2,
    price: '£4.20',
    available: stock['PRD-102'],
  });
  assert.strictEqual(listProducts({ X: { productName: 'Jam', producerId: 'P9', unitPrice: 3 } }, {}, {})[0].available, 0);
});

test('a basket from the forms is filled in from the catalogue exactly like the sample basket', () => {
  assert.deepStrictEqual(completeItems(fromForm(basket.items), products, producers), basket.items);
});

test('the same product chosen twice becomes one line', () => {
  const items = completeItems([
    { productId: 'PRD-201', quantity: 2 },
    { productId: 'PRD-301', quantity: 1 },
    { productId: 'PRD-201', quantity: 3 },
  ], products, producers);
  assert.deepStrictEqual(items.map((i) => [i.productId, i.quantity]), [['PRD-201', 5], ['PRD-301', 1]]);
});

test('an empty basket or an unknown product is rejected', () => {
  assert.throws(() => completeItems([], products, producers), /no items/);
  assert.throws(() => completeItems(undefined, products, producers), /no items/);
  assert.throws(() => completeItems([{ productId: 'PRD-999', quantity: 1 }], products, producers), /Unknown product PRD-999/);
});

test('the sample basket produces exactly the data the review-order form was tested with', () => {
  const result = determineDelivery(identifyProducers(basket.items), producers);
  assert.deepStrictEqual(result.producerOrders, atReview.producerOrders);
  assert.strictEqual(result.orderTotal, atReview.orderTotal);
});

test('each producer only gets their own items, in basket order', () => {
  const orders = identifyProducers(basket.items);
  assert.deepStrictEqual(orders.map((o) => o.producerId), ['PROD-01', 'PROD-02', 'PROD-03']);
  for (const order of orders) {
    assert.ok(order.items.every((item) => item.producerId === order.producerId));
  }
  assert.strictEqual(orders.reduce((n, o) => n + o.items.length, 0), basket.items.length);
});

test('prices add up to the penny', () => {
  const orders = identifyProducers([
    { productId: 'A', productName: 'Apple', producerId: 'P1', producerName: 'Farm', quantity: 3, unitPrice: 0.1 },
    { productId: 'B', productName: 'Pear', producerId: 'P1', producerName: 'Farm', quantity: 1, unitPrice: 0.2 },
  ]);
  assert.strictEqual(orders[0].subtotal, 0.5);
  const { orderTotal } = determineDelivery(orders, {});
  assert.strictEqual(orderTotal, 0.5);
});

test('a producer without delivery details falls back to collection', () => {
  const orders = identifyProducers([
    { productId: 'X', productName: 'Honey', producerId: 'PROD-99', producerName: 'New Farm', quantity: 1, unitPrice: 6 },
  ]);
  const { producerOrders } = determineDelivery(orders, producers);
  assert.strictEqual(producerOrders[0].deliveryMethod, FALLBACK_DELIVERY);
});

test('an empty basket or missing producer orders is rejected', () => {
  assert.throws(() => identifyProducers([]), /no items/);
  assert.throws(() => identifyProducers(undefined), /no items/);
  assert.throws(() => determineDelivery([], producers), /no producer orders/);
});

test('every problem the stock service finds becomes a customer-friendly message', () => {
  const { stockIssues } = checkStock([
    { productId: 'PRD-201', quantity: stock['PRD-201'] + 1 },
    { productId: 'PRD-102', quantity: 0 },
    { productId: 'PRD-999', quantity: 1 },
    { productId: 'PRD-301', quantity: 1 },
  ]);
  assert.deepStrictEqual(stockIssueMessages(stockIssues, products), [
    `Mature cheddar 400g: only ${stock['PRD-201']} left, you asked for ${stock['PRD-201'] + 1}`,
    'Free-range eggs (12): please choose a quantity of 1 or more',
    'PRD-999: not available at the moment (out of season or no longer sold)',
  ]);
});

test('a product with no stock left is shown as out of stock', () => {
  assert.deepStrictEqual(
    stockIssueMessages([{ productId: 'PRD-301', requested: 1, available: 0, reason: 'Insufficient stock' }], products),
    ['Sourdough loaf: out of stock'],
  );
  assert.deepStrictEqual(stockIssueMessages(undefined), []);
});
