// Job workers for the Checkout & Stock Validation service tasks (PW3 / SCRUM-19).
// AI-assisted code; reviewed and understood by the team.
// check-stock is handled separately by the stock service (US2).

const fs = require('node:fs');
const path = require('node:path');
const { Camunda8 } = require('@camunda8/sdk');
const {
  listProducts,
  completeItems,
  identifyProducers,
  determineDelivery,
  stockIssueMessages,
  CHECKOUT_FAILED_MESSAGE,
} = require('./checkout');

const SHARED = path.join(__dirname, '..', '..', 'shared');
// Read on every job so changes to the shared files (e.g. stock reduced by payment) are picked up.
const readShared = (file) => JSON.parse(fs.readFileSync(path.join(SHARED, file), 'utf8'));

const camunda = new Camunda8({
  ZEEBE_GRPC_ADDRESS: 'grpc://localhost:26500',
  CAMUNDA_AUTH_STRATEGY: 'NONE',
});

const zeebe = camunda.getZeebeGrpcApiClient();

// Fail the job without retries so a data problem shows up as an incident in Operate.
function failJob(job, error) {
  console.error(`Job ${job.key} (${job.type}) failed: ${error.message}`);
  return job.fail({ errorMessage: error.message, retries: 0 });
}

zeebe.createWorker({
  taskType: 'list-products',
  taskHandler: (job) => {
    try {
      const products = listProducts(readShared('products.json'), readShared('producers.json'), readShared('stock.json'));
      console.log(`Basket ${job.variables.basketId}: showing ${products.length} products`);
      return job.complete({ products });
    } catch (error) {
      return failJob(job, error);
    }
  },
});

zeebe.createWorker({
  taskType: 'identify-producers',
  taskHandler: (job) => {
    try {
      const items = completeItems(job.variables.items, readShared('products.json'), readShared('producers.json'));
      const producerOrders = identifyProducers(items);
      console.log(`Basket ${job.variables.basketId}: ${producerOrders.length} producer(s) involved`);
      return job.complete({ items, producerOrders });
    } catch (error) {
      return failJob(job, error);
    }
  },
});

zeebe.createWorker({
  taskType: 'determine-delivery',
  taskHandler: (job) => {
    try {
      const result = determineDelivery(job.variables.producerOrders, readShared('producers.json'));
      console.log(`Basket ${job.variables.basketId}: order total £${result.orderTotal.toFixed(2)}`);
      return job.complete(result);
    } catch (error) {
      return failJob(job, error);
    }
  },
});

zeebe.createWorker({
  taskType: 'notify-stock-issue',
  taskHandler: (job) => {
    const stockMessages = stockIssueMessages(job.variables.stockIssues, readShared('products.json'));
    console.log(`Basket ${job.variables.basketId} – stock issues for the customer:`);
    stockMessages.forEach((line) => console.log(`  - ${line}`));
    return job.complete({ stockMessages });
  },
});

zeebe.createWorker({
  taskType: 'notify-checkout-failed',
  taskHandler: (job) => {
    console.log(`Basket ${job.variables.basketId} – ${CHECKOUT_FAILED_MESSAGE}`);
    return job.complete();
  },
});

console.log('Checkout workers running – waiting for list-products, identify-producers, determine-delivery, notify-stock-issue and notify-checkout-failed jobs...');
