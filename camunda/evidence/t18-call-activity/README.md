# T18 evidence: checkout calls Payment & Order Processing

This folder shows that the checkout process starts the payment process by itself, through the call activity added in T18. One order runs from checkout into payment in Camunda 8 Run, with no variables copied by hand.

- **What was tested:** `camunda/checkout/checkout-stock-validation.bpmn`, where the call activity "Payment & Order Processing" calls the process `PaymentOrderProcessing` (`camunda/payment/payment-order-processing.bpmn`).
- **Run by:** Makenzie, on 9 December 2026, after T18 was merged into `main`.
- **How it was started:** the checkout process only, with a basket (`BASKET-PW9-12091331-T1`, customer `CUST-207`). Payment was not started separately.

## Screenshots

| File | What it shows |
|---|---|
| `t18-01-checkout-called-instance.jpg` | Operate, the completed checkout instance `2251799813995785` (Checkout & Stock Validation, version 1, 13:31:58 to 13:32:01). The path goes through "Payment & Order Processing" to the end event "Checkout and payment finished". The header has a **Called Instances** link ("View All"). The variables carry the order through, for example `allInStock` true, `confirmationSent` true and `marketplaceCommission` 1.51. |
| `t18-02-payment-instance-by-parent-key.jpg` | Operate, Processes, filtered by **Parent Process Instance Key** `2251799813995785`. It returns exactly **1 result**: "Payment & Order Processing", instance `2251799813995860` (version 3), completed, 13:32:00 to 13:32:01. Its parent is the checkout instance above. |

## What this proves

- The checkout instance has one called instance, and it is the payment process.
- The payment instance ran inside the checkout run and completed, and the checkout instance then reached "Checkout and payment finished".
- Both instances finished in the same run (13:31:58 to 13:32:01), so there was no manual step between them.

## Limits

- This is one run of the normal (successful) path. The declined, unavailable and out-of-stock paths are covered in `camunda/evidence/end-to-end/` (PW9) and `camunda/evidence/checkout-sprint3/`.
- The Operate header shows a "View All" link under Called Instances and not the number 1. The count of 1 is shown by the second screenshot, which filters on the parent key and returns one result.

AI was used in an assistive role in preparing this document.
