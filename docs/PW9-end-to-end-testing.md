# PW9 – End-to-end testing

**Owner:** Mackenzie · **Jira:** SCRUM-25 (PW9) · also verifies SCRUM-12 (US7) and SCRUM-13 (US8)
**Date tested:** ____ December 2026 · **Commit tested:** `________` (run `git log --oneline -1`)

This tests the linked flow: **Checkout & Stock Validation** calls **Payment & Order Processing** through the call activity added in T18. Every alternative and exception path in Use Case 2 is included: insufficient stock, payment declined, payment service unavailable, stock service unavailable and timeouts.

## 1. Set-up

| Item | Value |
|---|---|
| Camunda | Camunda 8 Run 8.10.9 (local), Desktop Modeler 5.52.0 |
| Deployed | `camunda/checkout/checkout-stock-validation.bpmn` with `browse-products.form`, `amend-basket.form` and `review-order.form`; `camunda/payment/payment-order-processing.bpmn` with `enter-payment-details.form` and `payment-declined.form` |
| Workers running (4 terminals, plus a 5th for the script) | `camunda/stock-service` → `node camunda-worker.js` · `camunda/checkout/workers` → `node worker.js` · `camunda/payment-service` → `node worker.js` · `camunda/payment/workers` → `node worker.js` |
| Starting stock | `git restore camunda/shared/stock.json` before the tests: PRD-101 20, PRD-102 30, PRD-201 15, PRD-202 25, PRD-301 10 |
| Start variables | The script starts **checkout only**, with `basketId` `BASKET-PW9-<run>-<test>` and `customerId` `CUST-207`. For T8 by hand, use `{"basketId": "BASKET-9008", "customerId": "CUST-207"}` |
| Payment test tokens | `tok_visa_test` → SUCCESS · `tok_declined` → DECLINED · `tok_unavailable` → payment service unavailable (`PAYMENT_SERVICE_UNAVAILABLE` error) |

Checkout always ends at **Checkout and payment finished** once payment has run, whatever the payment outcome. The payment outcome is shown by the payment process's own end event (open the called instance in Operate).

## 2. Scenarios and results

T1–T7 and T9 are **automated** by `camunda/e2e/run-e2e.js` (see `camunda/e2e/README.md`). It completes every user task through the REST API and checks end events, variables and `stock.json`. Its full output, with process instance numbers for Operate, is in `camunda/evidence/pw9/pw9-results.md`. T8 is run by hand. T10 is covered by existing evidence.

Basket used in T1: 1 × Seasonal vegetable box (PRD-101), 2 × Mature cheddar (PRD-201), 1 × Sourdough loaf (PRD-301).

| ID | Scenario | Steps | Expected result | Result | Evidence |
|---|---|---|---|---|---|
| **T1** | Happy path, full order | Browse: add the T1 basket → stock check → review: confirm → payment: `tok_visa_test` | Checkout → payment called → payment ends **Producers notified**; checkout ends **Checkout and payment finished**. `orderTotal` 30.25, `marketplaceCommission` 1.51, 3 producer orders, 3 `[notify-producer]` lines, each with a required-by date 48 h ahead. `shared/stock.json`: PRD-101 19, PRD-201 13, PRD-301 9 | ☐ Pass ☐ Fail | `pw9-01-…` |
| **T2** | Stock reduced by payment is seen by the next checkout (T19) | Straight after T1, start a new checkout and add 10 × Sourdough loaf (PRD-301) | Stock check finds only 9 left → **Amend basket** shows "Insufficient stock" for PRD-301 | ☐ Pass ☐ Fail | `pw9-02-…` |
| **T3** | Insufficient stock → amend → continue (US3) | Add 15 × Sourdough loaf → amend form: change to 2 → submit | Stock check runs again and passes → review → pay with `tok_visa_test` → **Producers notified** | ☐ Pass ☐ Fail | `pw9-03-…` |
| **T4** | Insufficient stock → cancel | Add 15 × Sourdough loaf → amend form: cancel | Checkout ends **Checkout cancelled**; payment is never called; stock unchanged | ☐ Pass ☐ Fail | `pw9-04-…` |
| **T5** | Payment declined → retry → success (US7) | T1 basket → payment: `tok_declined` → declined form: **Retry** → payment: `tok_visa_test` | Declined form shows the amount and reason "card declined"; order details kept (same `orderId`, basket and total); stock **not** reduced after the decline; after retry, payment ends **Producers notified** and stock is reduced **once** | ☐ Pass ☐ Fail | `pw9-05-…` |
| **T6** | Payment declined → cancel (US7) | T1 basket → payment: `tok_declined` → declined form: **Cancel** | Payment ends **Order cancelled**; no `update-stock`, no producer notified, stock unchanged | ☐ Pass ☐ Fail | `pw9-06-…` |
| **T7** | Payment service unavailable → 3 retries → payment pending (US8) | T1 basket → payment: `tok_unavailable` → wait about 1 minute | **Service unavailable** error event → retry count goes 1, 2, 3 with a 10 s wait each time → **Flag for administrator to check payment status** → **Tell customer payment is pending** → payment ends **Order held until payment is confirmed**. `orderStatus` = `PAYMENT_PENDING`; stock unchanged; order not terminated | ☐ Pass ☐ Fail | `pw9-07-…` |
| **T8** | Payment service not responding (timeout, US8) | Stop the payment-service worker (Ctrl + C) → T1 basket → payment: `tok_visa_test` → wait about 2 minutes → restart the worker | **No response (30s)** timer fires on each try → same retry path as T7 → **Order held until payment is confirmed** | ☐ Pass ☐ Fail | `pw9-08-…` |
| **T9** | Stock service unavailable (T26) | Rename `camunda/shared/stock.json` to `stock.json.bak` → start checkout and add any item → rename it back straight away | **Stock service unavailable** error event → **Ask customer to try later** → **Checkout failed**; payment never called | ☐ Pass ☐ Fail | `pw9-09-…` |
| **T10** | Customer doesn't respond (30-minute timers, T26) | Not re-run, because of the 30-minute wait | Covered by Yunus's Sprint 3 evidence: `checkout-sprint3/s3-12-…` (amend) and `s3-13-…` (review) both end **Checkout expired** | Covered | `checkout-sprint3/` |

## 3. Unit tests

Run `npm test` in each folder and record the counts.

| Folder | Tests | Result |
|---|---|---|
| `camunda/payment/workers` | 14 | ____ pass / ____ fail |
| `camunda/payment-service` | | ____ pass / ____ fail |
| `camunda/checkout/workers` | | ____ pass / ____ fail |
| `camunda/stock-service` | | ____ pass / ____ fail |

## 4. Acceptance criteria checked

| Story | Criterion | Shown by |
|---|---|---|
| US7 | A declined payment shows a clear message to the customer | T5 (declined form) |
| US7 | The order details are kept | T5 (same `orderId`, basket and total after retry; stock not reduced) |
| US7 | The customer can retry payment or cancel the order | T5 (retry), T6 (cancel) |
| US8 | If the payment service does not respond, the order is held rather than terminated | T7, T8 (`PAYMENT_PENDING`, "Order held until payment is confirmed") |
| US8 | Payment is retried automatically a set number of times | T7, T8 (3 tries, 10 s apart) |
| US8 | If all retries fail, the customer is informed and the case is flagged for follow-up | T7, T8 (flag and pending-message workers in the log) |
| T19 | Stock reduced after payment is seen at checkout | T1 → T2 |

## 5. Issues found

| # | Issue | Severity | Action |
|---|---|---|---|
| 1 | Checkout ends at the same end event ("Checkout and payment finished") whether payment succeeded, was cancelled or is pending. The outcome is only visible in the payment process. | Low | Recorded for Task 2: checkout could check `paymentStatus` / `orderStatus` after the call activity |
| | | | |

## 6. Reset after testing

`git restore camunda/shared/stock.json`, so the starting stock is unchanged for everyone. Check `git status` shows no changed files before committing.

*AI was used in an assistive role to draft this test plan and write the automated test. Mackenzie ran the tests and recorded the results.*
