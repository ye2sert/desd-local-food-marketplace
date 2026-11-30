// Payment decision for the simulated payment service (PW5 / US6, T24).
// AI-assisted code; reviewed and understood by the team.
//
// This is a sandbox: no real card is ever charged. Like real sandbox payment
// providers, special test tokens decide the outcome so every path can be tested.

const TEST_TOKENS = {
  DECLINED: 'tok_declined',       // the "bank" refuses the payment
  UNAVAILABLE: 'tok_unavailable', // the payment service is down
};

function decidePayment(amount, paymentToken) {
  if (paymentToken === TEST_TOKENS.UNAVAILABLE) {
    return { paymentStatus: 'UNAVAILABLE' };
  }

  if (paymentToken === TEST_TOKENS.DECLINED) {
    return { paymentStatus: 'DECLINED', declineReason: 'CARD_DECLINED' };
  }

  if (!(amount > 0)) {
    return { paymentStatus: 'DECLINED', declineReason: 'INVALID_AMOUNT' };
  }

  return {
    paymentStatus: 'SUCCESS',
    transactionId: `TXN-${Date.now()}`,
    declineReason: null, // clears the reason left by an earlier declined attempt
  };
}

module.exports = { decidePayment, TEST_TOKENS };
