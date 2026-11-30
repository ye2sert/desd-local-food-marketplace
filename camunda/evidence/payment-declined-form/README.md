# Payment declined form evidence (Rohan)

## PW6c – Camunda Form, payment declined (retry or cancel) (SCRUM-22) – 28 November 2026

`camunda/payment/payment-declined.form` (form ID `payment-declined`) is the form for the "Payment declined – retry or cancel?" user task in the payment process (US7). It shows the order total and why the payment was declined, tells the customer the order has been kept, and asks them to choose:

- **Try again** → `retryChoice = "retry"` → back to "Enter payment details"
- **Cancel my order** → `retryChoice = "cancel"` → "Order cancelled"

The decline comes from the simulated payment service with the test token `tok_declined` (T24, SCRUM-54).

| File | Shows |
|---|---|
| `pw6c-01-declined-form.png` | The form in Tasklist: £36.25 not accepted, the reason, and the retry or cancel choice |
| `pw6c-02-retry-back-to-payment.png` | After "Try again", the process returns to "Enter payment details" |
| `pw6c-03-retry-then-success.png` | Second attempt with `tok_visa_test` succeeds and the order completes ("Producers notified"); `declineReason` is cleared |
| `pw6c-04-cancel-ends-order.png` | After "Cancel my order", the process ends at "Order cancelled" |

### Note

`pw6c-02` and `pw6c-03` continue the declined instance from the T24 test, which had stopped with a "Form not found" incident before this form existed. After the form was deployed, the incident was retried in Operate and the task opened with this form.

*AI was used in an assistive role in writing this document and the form. It was reviewed by our team and changes were made.*
