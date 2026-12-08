// AI was used in an assistive role in writing this code.
// Review and test before marking as complete.

const { Camunda8 } = require('@camunda8/sdk');
const { checkStock } = require('./worker.js');

const camunda = new Camunda8({
  ZEEBE_GRPC_ADDRESS: 'grpc://localhost:26500',
  ZEEBE_REST_ADDRESS: 'http://localhost:8080',
  CAMUNDA_AUTH_STRATEGY: 'NONE'
});

const zeebe = camunda.getZeebeGrpcApiClient();

console.log('Starting check-stock worker...');

zeebe.createWorker({
  taskType: 'check-stock',
  taskHandler: async (job) => {
    console.log('Received stock-check job:', job.key);

    const items = job.variables.items || [];

    let result;

    try {
      result = checkStock(items);
    } catch (error) {
      console.error('Stock service unavailable:', error.message);

      return job.error({
        errorCode: 'STOCK_SERVICE_UNAVAILABLE',
        errorMessage: 'Unable to check stock. Please try again later.'
      });
    }

    console.log('Stock check result:', result);

    return job.complete(result);
  }
});

console.log('Worker listening for check-stock jobs...');