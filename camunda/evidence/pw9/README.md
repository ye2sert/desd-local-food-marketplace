# PW9 – end-to-end test evidence

Owner: Mackenzie · Jira: SCRUM-25 (PW9), also SCRUM-12 (US7), SCRUM-13 (US8), T19

All runs come from one automated test run on 9 December 2026 (`node camunda/e2e/run-e2e.js`, **8 of 8 passed**). The full check list and process instance numbers are in `pw9-results.md`. Screenshots are from Operate (Camunda 8 Run 8.10.9). The `-path` screenshots show the route each instance took; the `-counts` and `-variables` screenshots are whole-window shots that also show the process instance number, the **Execution count** for each step and the key variables.

| Test | What it proves | Process instance(s) | Evidence |
|---|---|---|---|
| T1 – Happy path | Checkout calls payment (breadcrumb "Checkout & Stock Validation / Payment & Order Processing"); payment ends at "Producers notified"; `orderTotal` 30.25, `marketplaceCommission` 1.51, `paymentStatus` SUCCESS | checkout 2251799813995785, payment 2251799813995860 | `pw9-t1-checkout-path.png`, `pw9-t1-payment-path.png`, `pw9-t1-payment-variables.png` |
| T2 – Stock reduced by payment is seen by the next checkout (T19) | 10 × Sourdough fails the stock check because only 9 are left after T1 → Amend basket → Checkout cancelled; payment never starts | checkout 2251799813995980 | `pw9-t2-checkout-path.png` |
| T3 – Insufficient stock → amend → pay (US3) | "Check stock for each item" runs **2** times (fails, then passes after the amend, `allInStock` true); payment completes | checkout 2251799813996035, payment 2251799813996125 | `pw9-t3-checkout-counts.png`, `pw9-t3-checkout-path.png`, `pw9-t3-payment-path.png` |
| T4 – Insufficient stock → cancel | Amend basket → Checkout cancelled; payment never starts | checkout 2251799813996238 | `pw9-t4-checkout-path.png` |
| T5 – Payment declined → retry → success (US7) | "Enter payment details" and "Request payment" **2** each, "Payment declined – retry or cancel?" **1**, "Create marketplace order" **1** (order kept), ends at "Producers notified" | checkout 2251799813996291, payment 2251799813996352 | `pw9-t5-payment-counts.png`, `pw9-t5-checkout-path.png`, `pw9-t5-payment-path.png` |
| T6 – Payment declined → cancel (US7) | Declined → Cancel → "Order cancelled"; no stock update, no producer notified | checkout 2251799813996505, payment 2251799813996563 | `pw9-t6-checkout-path.png`, `pw9-t6-payment-path.png` |
| T7 – Payment service unavailable (US8) | "Request payment", "Service unavailable" and "Increment retry count" **3** each, "Wait 10s before retry" **2**; administrator flagged, customer told payment is pending; ends at "Order held until payment is confirmed"; `orderStatus` PAYMENT_PENDING, `retryCount` 3 | checkout 2251799813996637, payment 2251799813996699 | `pw9-t7-payment-counts-variables.png`, `pw9-t7-payment-counts.png`, `pw9-t7-checkout-path.png`, `pw9-t7-payment-path.png` |
| T9 – Stock service unavailable (T26) | "Check stock for each item" stopped by the error (⊘ 1) → "Ask customer to try later" → "Checkout failed"; payment has no count, so it never starts | checkout 2251799813996865 | `pw9-t9-checkout-counts.png`, `pw9-t9-checkout-path.png` |

## Worker logs

| File | What it shows |
|---|---|
| `pw9-payment-service.log` | The simulated payment service's answer to every payment request: SUCCESS for T1 and T3, DECLINED then SUCCESS for T5, DECLINED for T6, and UNAVAILABLE 3 times for T7 |
| `pw9-payment-workers.log` | The payment workers for each order: stock after payment (T1: PRD-101 19, PRD-201 13, PRD-301 9), the 5% commission (£1.51, and £0.43 for the £8.50 order in T3), and one notification per producer with a **required-by date 48 hours later** (e.g. created 9 Dec 13:32, required by 11 Dec 13:32). This is the evidence for the 48-hour notice. For T7 it shows the order held, the administrator flagged and the customer told payment is pending |

The first lines of `pw9-payment-workers.log` (before `ORD-1796823120319`) come from an earlier attempt, when the payment workers had not finished starting. Those instances were left waiting at "Enter payment details" and are not part of the results.

## Finding from testing

In those first lines, five orders created in the same millisecond got only two different order IDs (`ORD-1796823095588` and `ORD-1796823095589`), because `create-order` builds the ID from the current time. This did not affect the 8 scenarios, which run one at a time. A real marketplace with many customers at once would need unique IDs, for example a random UUID. This is recorded for Task 2.

T8 (payment service not responding, 30-second timer) and T10 (30-minute timers) are described in `docs/PW9-end-to-end-testing.md`.

*AI was used in an assistive role to write the automated test and this README. Mackenzie ran the tests and took the screenshots.*
