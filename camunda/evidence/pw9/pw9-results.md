# PW9 – automated end-to-end test results

Run: 09/12/2026, 13:32:52 · commit `3547fa8` · Camunda REST API http://localhost:8080/v2

**8 of 8 scenarios passed.** Produced by `node camunda/e2e/run-e2e.js`. The instance numbers can be opened in Operate.

| ID | Scenario | Result | Process instances |
|---|---|---|---|
| T1 | Happy path: browse → stock check → review → pay → producers notified | ✅ Pass | checkout `2251799813995785`, payment `2251799813995860` |
| T2 | Stock reduced by payment is seen by the next checkout (T19) | ✅ Pass | checkout `2251799813995980` |
| T3 | Insufficient stock → amend → stock re-check → pay (US3) | ✅ Pass | checkout `2251799813996035`, payment `2251799813996125` |
| T4 | Insufficient stock → cancel | ✅ Pass | checkout `2251799813996238` |
| T5 | Payment declined → retry → success (US7) | ✅ Pass | checkout `2251799813996291`, payment `2251799813996352` |
| T6 | Payment declined → cancel (US7) | ✅ Pass | checkout `2251799813996505`, payment `2251799813996563` |
| T7 | Payment service unavailable → 3 tries → order held, payment pending (US8) | ✅ Pass | checkout `2251799813996637`, payment `2251799813996699` |
| T9 | Stock service unavailable → checkout failed (T26) | ✅ Pass | checkout `2251799813996865` |

## Checks

### T1 – Happy path: browse → stock check → review → pay → producers notified

- ✔ Payment ends at "Producers notified"
- ✔ Checkout ends at "Checkout and payment finished"
- ✔ orderTotal = 30.25 (got 30.25)
- ✔ marketplaceCommission = 1.51 (5%) (got 1.51)
- ✔ 3 producer orders (got 3)
- ✔ paymentStatus = SUCCESS (got SUCCESS)
- ✔ Stock reduced by the basket in shared/stock.json (PRD-101 20, PRD-201 15, PRD-301 10 → PRD-101 19, PRD-201 13, PRD-301 9)

### T2 – Stock reduced by payment is seen by the next checkout (T19)

- ✔ Asking for 10 × PRD-301 (only 9 left after the last payment) fails the stock check (allInStock = false)
- ✔ Customer is sent to "Amend basket"
- ✔ Checkout ends at "Checkout cancelled"
- ✔ Payment is never started
- ✔ Stock unchanged

### T3 – Insufficient stock → amend → stock re-check → pay (US3)

- ✔ Stock check runs again after the amend
- ✔ Payment ends at "Producers notified"
- ✔ Only the amended quantity (2) is taken from stock (PRD-301 9 → 7)

### T4 – Insufficient stock → cancel

- ✔ Checkout ends at "Checkout cancelled"
- ✔ Payment is never started
- ✔ Stock unchanged

### T5 – Payment declined → retry → success (US7)

- ✔ Declined payment reaches the "retry or cancel" form
- ✔ paymentStatus = DECLINED with a reason for the form (DECLINED, CARD_DECLINED)
- ✔ Stock NOT reduced after the decline
- ✔ Order details kept: same orderId after retry (ORD-1796823136167 → ORD-1796823136167)
- ✔ Order created only once
- ✔ After retry, payment ends at "Producers notified"
- ✔ Stock reduced exactly once (PRD-101 19, PRD-201 13, PRD-301 7 → PRD-101 18, PRD-201 11, PRD-301 6)

### T6 – Payment declined → cancel (US7)

- ✔ Payment ends at "Order cancelled"
- ✔ No producer notified
- ✔ Stock unchanged

### T7 – Payment service unavailable → 3 tries → order held, payment pending (US8)

- ✔ "Service unavailable" error caught 3 times (3 tries)
- ✔ retryCount = 3 (got 3)
- ✔ Administrator flagged to check payment status
- ✔ Customer told payment is pending
- ✔ Payment ends at "Order held until payment is confirmed" (not terminated)
- ✔ orderStatus = PAYMENT_PENDING (got PAYMENT_PENDING)
- ✔ Stock unchanged

### T9 – Stock service unavailable → checkout failed (T26)

- ✔ "Stock service unavailable" error leads to "Checkout failed"
- ✔ Payment is never started
- ✔ Stock file restored and unchanged

T8 (payment service not responding, 30-second timer) is run by hand: see `docs/PW9-end-to-end-testing.md`. T10 (30-minute timers) is covered by `camunda/evidence/checkout-sprint3/`.

`camunda/shared/stock.json` is put back to its starting values when the test finishes.
