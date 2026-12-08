// Checkout logic for the Checkout & Stock Validation service tasks (PW3 / SCRUM-19).
// AI-assisted code; reviewed and understood by the team.

// Money is handled in whole pence so totals never pick up floating-point errors (e.g. 0.1 + 0.2).
const toPence = (pounds) => Math.round(pounds * 100);
const toPounds = (pence) => pence / 100;

const FALLBACK_DELIVERY = 'Collection from producer';

const formatPounds = (pounds) => `£${pounds.toFixed(2)}`;
const producerNameOf = (producers, producerId) => producers[producerId]?.producerName ?? producerId;

// list-products: the catalogue the customer browses and searches, with the stock left now.
function listProducts(products, producers, stock) {
  return Object.entries(products).map(([productId, product]) => ({
    productId,
    productName: product.productName,
    category: product.category,
    producerId: product.producerId,
    producerName: producerNameOf(producers, product.producerId),
    unitPrice: product.unitPrice,
    price: formatPounds(product.unitPrice),
    available: stock[productId] ?? 0,
  }));
}

// The browse and amend forms only send productId and quantity, so fill in the product,
// producer and price from the catalogue. A product chosen twice becomes one line.
function completeItems(items, products, producers) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('The basket has no items');
  }
  const byProduct = new Map();
  for (const { productId, quantity } of items) {
    const product = products[productId];
    if (!product) {
      throw new Error(`Unknown product ${productId}`);
    }
    if (byProduct.has(productId)) {
      byProduct.get(productId).quantity += quantity;
      continue;
    }
    byProduct.set(productId, {
      productId,
      productName: product.productName,
      producerId: product.producerId,
      producerName: producerNameOf(producers, product.producerId),
      quantity,
      unitPrice: product.unitPrice,
    });
  }
  return [...byProduct.values()];
}

// identify-producers: group the basket by producer, keeping the order producers first appear in.
function identifyProducers(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('The basket has no items');
  }
  const byProducer = new Map();
  for (const item of items) {
    if (!byProducer.has(item.producerId)) {
      byProducer.set(item.producerId, {
        producerId: item.producerId,
        producerName: item.producerName,
        items: [],
        subtotalPence: 0,
      });
    }
    const order = byProducer.get(item.producerId);
    order.items.push(item);
    order.subtotalPence += toPence(item.unitPrice) * item.quantity;
  }
  return [...byProducer.values()].map(({ subtotalPence, ...order }) => ({
    ...order,
    subtotal: toPounds(subtotalPence),
  }));
}

// determine-delivery: add each producer's delivery or collection option and work out the order total.
function determineDelivery(producerOrders, producers) {
  if (!Array.isArray(producerOrders) || producerOrders.length === 0) {
    throw new Error('There are no producer orders to arrange delivery for');
  }
  const withDelivery = producerOrders.map((order) => ({
    ...order,
    deliveryMethod: producers[order.producerId]?.deliveryMethod ?? FALLBACK_DELIVERY,
  }));
  const totalPence = withDelivery.reduce((sum, order) => sum + toPence(order.subtotal), 0);
  return { producerOrders: withDelivery, orderTotal: toPounds(totalPence) };
}

// notify-stock-issue: one customer-friendly line per problem found by check-stock.
// The reasons are the ones the stock service (camunda/stock-service/worker.js) returns.
function stockIssueMessages(stockIssues, products = {}) {
  return (stockIssues ?? []).map((issue) => {
    const name = issue.productName ?? products[issue.productId]?.productName ?? issue.productId;
    switch (issue.reason) {
      case 'Insufficient stock':
        return issue.available > 0
          ? `${name}: only ${issue.available} left, you asked for ${issue.requested}`
          : `${name}: out of stock`;
      case 'Product unavailable or out of season':
        return `${name}: not available at the moment (out of season or no longer sold)`;
      case 'Invalid quantity':
        return `${name}: please choose a quantity of 1 or more`;
      default:
        return `${name}: not available in the quantity requested`;
    }
  });
}

const CHECKOUT_FAILED_MESSAGE = "Sorry, we can't check stock right now. Please try again later.";

module.exports = {
  listProducts,
  completeItems,
  identifyProducers,
  determineDelivery,
  stockIssueMessages,
  CHECKOUT_FAILED_MESSAGE,
  FALLBACK_DELIVERY,
};
