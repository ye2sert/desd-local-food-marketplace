# Payment service evidence (Rohan)

## T24 – Payment service: DECLINED and unavailable responses (SCRUM-54) – 28 November 2026

The simulated payment service (`camunda/payment-service/`) now returns three outcomes. Like a real sandbox payment provider, test tokens decide the outcome:

| Token | Result | What the payment process does |
|---|---|---|
| `tok_visa_test` (or any other token) | `paymentStatus: "SUCCESS"` and a `transactionId` | Confirms and processes the order (US6) |
| `tok_declined` | `paymentStatus: "DECLINED"`, `declineReason: "CARD_DECLINED"` | Goes to "Payment declined – retry or cancel?" (US7) |
| `tok_unavailable` | BPMN error `PAYMENT_SERVICE_UNAVAILABLE` | Retries 3 times, then flags the order for an administrator and tells the customer the payment is pending (US8) |

Each run started the payment process with the same order (`BASKET-1042`, £36.25) and only the token changed.

| File | Shows |
|---|---|
| `t24-01-token-success.png` | Payment form with `tok_visa_test` |
| `t24-02-token-declined.png` | Payment form with `tok_declined` |
| `t24-03-token-unavailable.png` | Payment form with `tok_unavailable` |
| `t24-04-payment-service-terminal.png` | Payment service output: SUCCESS, DECLINED, then UNAVAILABLE three times (one per retry) |
| `t24-05-declined-in-operate.png` | Declined run reaches "Payment declined – retry or cancel?" |
| `t24-06a-unavailable-path-diagram.png` | Unavailable run: "Request payment" interrupted 3 times by the error, ending at "Order held until payment is confirmed" |
| `t24-06b-unavailable-retries-in-operate.png` | Unavailable run history with the three retries, `retryCount: 3` and `orderStatus: "PAYMENT_PENDING"` |
| `t24-07-unit-tests.png` | `node --test` in `camunda/payment-service/`: 5 tests pass |

### Notes

- The incident "Form not found" in `t24-05` is expected: the `payment-declined` form is PW6c (SCRUM-22), which is built next. It shows the process correctly reached the declined task.
- The retry, flag and pending path is Mackenzie's payment BPMN and workers (US8). T24 provides the service behaviour that triggers it.

*AI was used in an assistive role in writing this document. It was reviewed by our team and changes were made.*
