# Checkout & Stock Validation – Sprint 3 (8 December 2026)

The updated checkout BPMN (`camunda/checkout/checkout-stock-validation.bpmn`, version 3 in Camunda) and the `browse-products`, `amend-basket` and `review-order` forms were deployed to Camunda 8 Run 8.10.9. They were run with the real workers from this branch: Tahmid's stock service (`check-stock`, `camunda-worker.js`) and the checkout workers (`list-products`, `identify-producers`, `determine-delivery`, `notify-stock-issue`, `notify-checkout-failed`). The forms were filled in through Tasklist, apart from the steps marked "API" below, which completed a task without changing anything so we could get to the path being tested.

| Run | Basket | Covers | What happened |
|---|---|---|---|
| **A** | `BASKET-2001`, started empty | US11, US4 | The customer searched for "dairy" and "loaf" and added 2 × Mature cheddar, 1 × Whole milk and 1 × Sourdough loaf. The stock check passed, and the review showed the order split between two producers (£12.80 collection and £4.25 home delivery, £17.05 in total). The customer confirmed and the order ended at **Order ready for payment** |
| **B** | `BASKET-2002`, sample basket with 16 × Mature cheddar (15 in stock) | US3, PW6d | Browse was completed unchanged. The stock check found the problem, and the amend form said "Mature cheddar 400g: only 15 left, you asked for 16". The customer lowered the cheddar to 2 and removed the milk. Stock was checked **again** and passed. The customer confirmed at **Order ready for payment** (£34.45) |
| **C** | `BASKET-2004`, 11 × Sourdough loaf (10 in stock) | US3 | Browse was completed by API. The amend form said "Sourdough loaf: only 10 left, you asked for 11". The customer unticked "Check stock again", and checkout ended at **Checkout cancelled** |
| **D** | `BASKET-2005`, sample basket | T26 | While the customer was browsing, the stock data (`camunda/shared/stock.json`) was made unavailable. When browse was completed (API), the stock service threw `STOCK_SERVICE_UNAVAILABLE`. The error boundary event led to **Ask customer to try later** → **Checkout failed**. The file was put back straight away |
| **E1** | `BASKET-3001`, 16 × Mature cheddar | T26 | Browse was completed by API. The customer left the amend form open, and after **30 minutes** the timer ended checkout at **Checkout expired** (21:47:33 → 22:17:34) |
| **E2** | `BASKET-3002`, sample basket | T26 | Browse was completed by API. The customer left the review form open, and after **30 minutes** the timer ended checkout at **Checkout expired** (21:47:33 → 22:17:34) |
| **F** | `BASKET-2006`, sample basket | US3 | Browse was completed by API, and the review was answered "No" (API). The amend form opened with no stock message. The customer removed the eggs, and the new basket went on to review |

| File | Shows |
|---|---|
| `s3-01-browse-all-products.png` | Run A: browse form with every product, its producer, type of food, price and stock left |
| `s3-02-browse-search-dairy.png` | Run A: searching "dairy" leaves only the two Chew Valley Dairy products |
| `s3-03-browse-basket-filled.png` | Run A: search "loaf" and the basket filled with three products |
| `s3-04-review-grouped-by-producer.png` | Run A: review form with the order grouped by producer, delivery or collection, and the total (US4, US5) |
| `s3-05-amend-basket-stock-problem.png` | Run B: amend form explaining the stock problem, with the basket ready to change |
| `s3-06-amend-basket-changed.png` | Run B: cheddar lowered to 2 and the milk removed, "Check stock again" ticked |
| `s3-07-review-after-amend.png` | Run B: review after the second stock check, £34.45 |
| `s3-08-amend-basket-cancel.png` | Run C: amend form with "Check stock again" unticked, so checkout is cancelled |
| `s3-09-operate-amend-loop.png` | Run B in Operate with execution counts: **Check stock for each item ×2**, Amend basket ×1, ended at Order ready for payment |
| `s3-10-operate-stock-service-unavailable.png` | Run D in Operate: Check stock terminated by the **Stock service unavailable** error event → Ask customer to try later → Checkout failed |
| `s3-11-amend-after-review-no.png` | Run F: amend form reached from the review; no stock message, because everything was in stock |
| `s3-12-operate-timeout-at-amend.png` | Run E1 in Operate: Amend basket ended by the **30 minutes** timer → Checkout expired |
| `s3-13-operate-timeout-at-review.png` | Run E2 in Operate: Review and confirm order ended by the **30 minutes** timer → Checkout expired |
| `s3-stock-worker.log` | Stock service output for every run, including `Stock service unavailable: ENOENT …` in run D |
| `s3-checkout-workers.log` | Checkout worker output: products shown, producers involved, order totals and the stock messages |
| `s3-unit-tests.txt` | `node --test` in `camunda/checkout/workers`: 11 of 11 tests pass |

Stock was not reduced in any run: checkout only reads `camunda/shared/stock.json`, and payment wasn't run.

*AI was used in an assistive role in running these tests and writing this document. It was reviewed by our team.*
