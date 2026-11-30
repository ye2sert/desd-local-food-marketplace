// Simulated payment service for PW5 / US6, extended in T24.
// Completes "request-payment" jobs from the payment process.
// AI-assisted code; reviewed and understood by the team.

const { Camunda8 } = require('@camunda8/sdk');
const { decidePayment } = require('./payment');

const camunda = new Camunda8({
  ZEEBE_GRPC_ADDRESS: 'grpc://localhost:26500',
  CAMUNDA_AUTH_STRATEGY: 'NONE',
});

const zeebe = camunda.getZeebeGrpcApiClient();

zeebe.createWorker({
  taskType: 'request-payment',
  taskHandler: (job) => {
    const amount = job.variables.amount ?? 0;
    const paymentToken = job.variables.paymentToken;
    const result = decidePayment(amount, paymentToken);

    console.log(`Payment of £${amount} for job ${job.key}: ${result.paymentStatus}`);

    // Service down: throw the BPMN error caught by the boundary event on
    // "Request payment", which starts the retry path (US8).
    if (result.paymentStatus === 'UNAVAILABLE') {
      return job.error({
        errorCode: 'PAYMENT_SERVICE_UNAVAILABLE',
        errorMessage: 'Simulated payment service is unavailable',
      });
    }

    // SUCCESS or DECLINED: the "Payment result?" gateway checks paymentStatus (US6, US7).
    return job.complete(result);
  },
});

console.log('Payment service worker running – waiting for request-payment jobs...');
