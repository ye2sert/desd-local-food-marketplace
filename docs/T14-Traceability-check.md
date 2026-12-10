# T14 Traceability check: Use Case 2
 
Checks that the i* SR model, the strategic BPMN, the operational BPMN and the Camunda files agree for Use Case 2 (customer multi-vendor order, checkout and payment).
Sprint 2 plan, T14: "i* → strategic BPMN → operational BPMN → Camunda".
 
## Files checked (all in this repo)
 
| Level | File | Note |
|---|---|---|
| i* | `istar/SR.txt` (PW2) | The 14 dependencies are inside the SR model. All four actors are expanded (T20), so each dependency starts or ends at an element inside its actor. |
| i* | `istar/SD.txt`, `istar/SD.svg` (PW1, refined in T22) | Four collapsed actors with 15 dependencies between them. The `.txt` and the `.svg` hold the same 15 dependums. |
| Strategic BPMN | `bpmn/BPMN sprint 2.bpmn` | Called strategic in the root README. IDs in [brackets]. |
| Operational BPMN | `camunda/checkout/checkout-stock-validation.bpmn` (PW3), `camunda/payment/payment-order-processing.bpmn` (PW4) | IDs in [brackets]. |
| Camunda | job types in the two BPMN files; workers in `camunda/stock-service/`, `camunda/checkout/workers/`, `camunda/payment/workers/`, `camunda/payment-service/`; forms `review-order.form` and `enter-payment-details.form`; evidence in `camunda/evidence/` | Job type names in `code`. |
 

 
Method: no lecture defines a traceability procedure, so this uses the brief's wording and the Week 12 lab's instruction to relate the i* models to the BPMN models. Each i* element was looked up by name in each file. "Traced" means a step, job, form or data file carries out or supports the i* element. It does not mean a dependency is a BPMN message (the Week 12 slides say it is not). I read the files and the evidence folder.

Repeated on 10 Dec 2026 (T21) against the files on `main` after PR #57 (Yunus: browse and amend forms), T18 (call activity), PR #62 (T22: SD refinement) and PR #63 (T25: Task 2 readiness), with the expanded SR from T20. Every [ID] in this file was looked up in the BPMN files, and every file path and job type in the repo.
 
## 1. Actors
 
| i* actor | Strategic BPMN | Operational BPMN | Result |
|---|---|---|---|
| Customer | Pool "Customer" | No pool. Customer steps are user tasks, for example [Task_ConfirmOrder], [Task_EnterPaymentDetails] | Match, shown as user tasks |
| Local Food Marketplace | Pool "Local Food Marketplace" | Pools "Marketplace – Checkout & Stock Validation" and "Marketplace – Payment & Order Processing" | Match (two processes, linked by a call activity, T18) |
| Payment gateway (sandbox) | Pool "Payment gateway (sandbox)" | Pool "Payment gateway (sandbox)" (payment BPMN, no steps inside it) | Match (fixed, F1) |
| Producer (one of 40 SMEs) | Pool "Local producers (each of the 40 SMEs)" | Pool "Producer" (payment BPMN only, no steps inside it) | Match, wording differs only |
 
## 2. Dependencies in the SR (14) and the SD (15)
 
| # | Dependency: depender (element), dependum, dependee (element) | Strategic BPMN | Operational BPMN | Camunda | Result |
|---|---|---|---|---|---|
| 1 | Customer (Go to checkout), Stock availability confirmed (goal), Marketplace (Check stock) | [C_Unav] "Items unavailable"; [M_Stk] "In stock?" | [Gateway_StockCheck]; [Task_InformCustomer] | `notify-stock-issue`; evidence `checkout-06-out-of-stock.png` | Traced |
| 2 | Marketplace (Check stock), Amend the order (task), Customer (Amend basket) | [C_Amend] "Amend basket"; [C_Resub] | [Task_AmendBasket]; [Gateway_0asiv9h] "Continue with order?" | `amend-basket.form` (form ID `amend-basket`, PW6d); variable `continueCheckout` | Traced |
| 3 | Customer (Receive or collect the food), Delivery or collection time (resource), Marketplace (Order handed over) | [C_DelivC] "Delivery or collection time"; [M_SendHO] | [Task_DetermineArrangements] gives a method, no time | `determine-delivery` sets `deliveryMethod`; shown in `review-order.form` | Partly: method only, no time (F5) |
| 4 | Marketplace (Create and split order), Confirm the purchase (task), Customer (Review and confirm the purchase) | [C_Confirm] "Confirm purchase" | [Task_ConfirmOrder] "Review and confirm order"; [Gateway_10guzpw] | `review-order.form`, variable `orderConfirmed` | Traced |
| 5 | Customer (Receive order confirmation), Order confirmed (goal), Marketplace (Confirm order to customer) | [C_OrdConf]; [M_Conf2] | [Task_SendConfirmation] | `send-order-confirmation` (logs the message only) | Traced; log only |
| 6 | Marketplace (Take card payment), Payment details (resource), Customer (Enter payment details) | [C_Pay] "Enter payment details"; [M_Rcv] | [Task_EnterPaymentDetails] | `enter-payment-details.form`: `paymentMethod`, sandbox `paymentToken` | Traced |
| 7 | Marketplace (Take card payment), Payment decision made (goal), Payment gateway (Payment approved or declined) | [G_Check]; [G_Gw] "Approved?" | [Task_RequestPayment]; [Gateway_PaymentResult] "Payment result?" with the `paymentStatus = "SUCCESS"` condition; [Task_RetryOrCancel] on a decline | `request-payment`; `decidePayment` returns SUCCESS or DECLINED (T24); `payment-declined.form` | Traced |
| 8 | Marketplace (Take card payment), Payment status (resource), Payment gateway (Look up the payment) | [M_Chk] "Check payment status"; [G_SStart], [G_SEnd] | [Task_FlagForAdmin] "Flag for administrator to check payment status"; [Task_NotifyCustomerFailure] "Tell customer payment is pending" | `flag-payment-for-admin`, `notify-customer-payment-pending` | Partly: an administrator checks the status, there is no automated status call (F6) |
| 9 | Payment gateway (Check the payment), Payment request (resource), Marketplace (Take card payment) | [M_Ask__send]; [G_Start] | [Task_RequestPayment] | `request-payment` | Traced |
| 10 | Producer (Prepare the products), Adequate notice (48 hours) (quality), Marketplace (Producer gets adequate notice) | [M_Ident__n] "Check the 48 hours' notice can be met" | Text annotation on [Task_NotifyProducers]: "Producers get at least 48 hours' notice" | `notify-producer` sets a required-by date at least 48 hours ahead (`LEAD_TIME_HOURS` in `logic.js`) | Traced |
| 11 | Producer (Read the order), Order details (resource), Marketplace (Show order in producer's list) | [M_Notify__a]; [P_Read] | [Task_NotifyProducers]; [Task_SplitOrder] | `split-order-by-producer`; `notify-producer` message holds only that producer's items | Traced |
| 12 | Marketplace (Arrange delivery), Order prepared for handover (goal), Producer (Prepare the products) | [P_Prep]; [P_Ready]; [M_RR] | None | None | Not traced (F5) |
| 13 | Marketplace (Arrange collection), Hand over order to customer (task), Producer (Hand over at the farm) | [P_Coll] "Hand over at the farm"; [P_Deliver]; [M_RHO] | None | None | Not traced (F5) |
| 14 | Marketplace (Stock levels), Up-to-date stock levels (resource), Producer (Update stock levels) | None in Sprint 2 (the producer's "Update stock" task is only in the Sprint 1 file) | None | Stock is read and updated in `camunda/shared/stock.json`; nothing models the producer updating it | Not traced |
| 15 | Customer, Stock issue information (resource), Marketplace. In the SD only, not in the SR (F13) | [C_Unav] "Items unavailable"; [M_Short] "Tell customer items are short" | [Task_InformCustomer] "Inform customer of stock issue" | `notify-stock-issue`; evidence `checkout-06-out-of-stock.png` | Traced; SD only |
 
## 3. SR elements
 
| i* element | Strategic BPMN | Operational BPMN | Camunda | Result |
|---|---|---|---|---|
| Process customer order (root task) | Marketplace pool | Two processes, checkout then payment | [Call_PaymentOrderProcessing] "Payment & Order Processing" in the checkout BPMN calls `PaymentOrderProcessing` (T18). Not yet run in Camunda; PW9 tests it | Traced (F10) |
| Check stock (task) | [M_Check] | [Task_CheckStock] | `check-stock` (`camunda/stock-service/camunda-worker.js`) | Traced |
| Stock levels (resource) | [DS_Stock] | [DataStoreReference_1fzlofz] "Stock levels" (checkout), [DataStore_Products] "Stock levels" (payment) | One file, `camunda/shared/stock.json`, used by `check-stock` and `update-stock` | Traced |
| Create and split order (task) | [M_Order] with [M_Order__o], [M_Order__sp] | [Task_CreateOrder], [Task_SplitOrder] | `create-order`, `split-order-by-producer` | Traced |
| Calculate producer amounts and 5% commission (task) | [M_Upd__r], after payment | [Task_CalculateCommission], after payment | `calculate-commission`; `COMMISSION_RATE` 0.05; evidence `full-run-05a-payment-variables.png` | Traced |
| Confirm order to customer (task) | [M_Conf2] | [Task_SendConfirmation] | `send-order-confirmation` | Traced |
| Update stock (task) | [M_Upd__st] | [Task_UpdateStock] | `update-stock` (`camunda/payment/workers/worker.js`) | Traced |
| Payment taken (goal) | [M_Ask]; [M_Appr] | [Task_RequestPayment]; [Gateway_PaymentResult] | `request-payment` | Traced |
| Take card payment (task) | [M_Ask__send] | [Task_EnterPaymentDetails], [Task_RequestPayment] | Form takes Visa, Mastercard, Apple Pay or Google Pay as a sandbox token | Traced |
| Take PayPal payment (A1) | None | None | Not in the form | Not traced (F2) |
| Producers notified (goal) | [M_Notify] | [Task_NotifyProducers]; [End_ProducersNotified] | `notify-producer` | Traced |
| Show order in producer's list (task) | [M_Notify__a] | [Task_NotifyProducers] (one path, no list) | `notify-producer` logs a message | Partly (F3) |
| Email or phone the order (task) | [M_Notify__b] | None | None | Not traced (F3) |
| Order handed over (goal) | [M_HG]; [M_Rec] | None | None | Not traced (F5) |
| Arrange delivery (task) | [M_Del] | [Task_DetermineArrangements] | `determine-delivery`: "Home delivery" | Partly (F5) |
| Arrange collection (A3) (task) | [M_Col]; [P_Coll] | [Task_DetermineArrangements] | `determine-delivery`: "Collection from Chew Valley farm shop" | Partly (F5) |
| Producer gets adequate notice, 48 hours (quality) | [M_Ident__n] | Text annotation on [Task_NotifyProducers] | `notify-producer` (48 hours) | Traced |
| Every producer can be reached (quality) | [M_Notify__g] "Producer uses the platform?" | None | None | Not traced (F3) |
| Customer: Buy local food from one or more producers (root task) | Pool "Customer" [Process_Customer] | No pool. Customer steps are user tasks in the checkout and payment processes | One order runs from "Customer starts shopping" through checkout into payment: [Call_PaymentOrderProcessing] calls `PaymentOrderProcessing` (T18) | Partly: pool level only |
| Customer: Browse or search products (task) | [C_Browse] | [Activity_1bmt609] "Browse or search products", after [Activity_15vxolg] "Show products" | `browse-products.form` (US11); job type `list-products`; catalogue in `camunda/shared/products.json` | Traced |
| Customer: Add products to basket (task) | [C_Basket] | [Activity_1bmt609] "Browse or search products" | The "Your basket" list in `browse-products.form`; variable `items` | Traced |
| Customer: Go to checkout (task) | [C_Send] | [Activity_1bmt609] completed, then [Task_CheckStock] | Completing `browse-products.form` sends the basket to the stock check. The old start event "Customer proceeds to checkout" is now "Customer starts shopping" [StartEvent_Checkout] | Traced |
| Customer: Amend basket (task) | [C_Amend] | [Task_AmendBasket] | `amend-basket.form` (PW6d); variable `continueCheckout` | Traced |
| Customer: Review and confirm the purchase (task) | [C_Review], [C_Confirm] | [Task_ConfirmOrder] "Review and confirm order" | `review-order.form`, variable `orderConfirmed` | Traced |
| Customer: Enter payment details (task) | [C_Pay] | [Task_EnterPaymentDetails] | `enter-payment-details.form` | Traced |
| Customer: Receive order confirmation (task) | [C_OrdConf] | Sent by [Task_SendConfirmation]; no customer step | `send-order-confirmation` logs the message only | Partly: sent, not shown to the customer |
| Customer: Receive or collect the food (task) | [C_Receive] | None | None | Not traced (F12) |
| Producer: Supply customer orders (root task) | Pool "Local producers" [Process_Producers] | Pool "Producer" in the payment BPMN, no steps inside it | None | Partly: pool level only |
| Producer: Read the order (task) | [P_Read] | The "Producer" pool receives the "Order notification" message from [Task_NotifyProducers] | `notify-producer` logs the message | Partly: message only, no producer step |
| Producer: Prepare the products (task) | [P_Prep] | None | None | Not traced (F12) |
| Producer: Order handed over to the customer (goal) | [P_HG] "Handover method?" | None | None | Not traced (F12) |
| Producer: Deliver to customer (A4) (task) | [P_Deliver] | None | None | Not traced (F12) |
| Producer: Hand over at the farm (A3) (task) | [P_Coll] | None | None | Not traced (F12) |
| Producer: Update stock levels (task) | None in Sprint 2 ("Update stock" [Producer_UpdateStockLevels] is only in `bpmn/BPMN sprint 1.bpmn`) | None | None. Stock in `camunda/shared/stock.json` is changed by `update-stock` after payment, not by the producer | Not traced (F7, F12) |
| Payment gateway: Handle payment requests (sandbox) (root task) | Pool "Payment gateway (sandbox)" [Process_Gateway] | Pool "Payment gateway (sandbox)", no steps inside it | `camunda/payment-service/` (simulated service) | Partly: pool level only |
| Payment gateway: Check the payment (task) | [G_Check] | Messages "Payment request" and "Payment result" with [Task_RequestPayment] | `decidePayment` in `camunda/payment-service/payment.js` | Traced (simulated) |
| Payment gateway: Payment approved or declined (goal) | [G_Gw] "Approved?" | [Gateway_PaymentResult] "Payment result?" (in the Marketplace process) | `decidePayment` returns SUCCESS or DECLINED (T24); evidence in `camunda/evidence/payment-service/` (`t24-01-token-success.png`, `t24-02-token-declined.png`, `t24-03-token-unavailable.png`) | Traced |
| Payment gateway: Approve the payment (task) | [G_Ok] | "Approved" path of [Gateway_PaymentResult] | `paymentStatus: 'SUCCESS'` | Traced |
| Payment gateway: Decline the payment (task) | [G_No] | "Declined" path of [Gateway_PaymentResult] to [Task_RetryOrCancel] | `decidePayment` returns DECLINED for the test token `tok_declined` or an amount that is not above 0; `payment-declined.form`; evidence `camunda/evidence/payment-declined-form/` | Traced |
| Payment gateway: Look up the payment, on a status enquiry (task) | [G_Look], [G_SStart] | None | None | Not traced (F6) |
 
## 4. Reverse check: operational and Camunda steps with no i* element
 
These are process steps, so having no i* element is fine. Listed so nothing is missed.

- Payment retry and cancel steps [Task_RetryOrCancel] and [Task_IncrementRetryCount], and "Stock service unavailable" [Event_03qj9y1]: error handling, no SR element. The stock worker raises `STOCK_SERVICE_UNAVAILABLE` and it is tested (`camunda/evidence/stock-service/07_Stock_Service_Unavailable_BPMN_Test.png`). [Task_FlagForAdmin] and [Task_NotifyCustomerFailure] are traced to dependency #8. The administrator has no i* actor.
- Timers: 30 minutes (checkout), 30 seconds and 10 seconds (payment), 1 day and 30 seconds (strategic, tagged "assumed"). None is in the brief.
- Payment retry count: the payment scope proposes 3 and the BPMN uses `retryCount < 3`. It is a team proposal, not a case fact.
- The test tokens `tok_declined` and `tok_unavailable` in `camunda/payment-service/payment.js` are sandbox controls with no i* element. The brief allows simulated payment services.

## 5. Findings and what to do
 
| # | Finding | Why it matters | Suggested action | Status |
|---|---|---|---|---|
| F1 | The gateway has two names. i* and the strategic BPMN say "Payment gateway (sandbox)". The payment BPMN says "Payment Service (simulated)". The README and Camunda files also say simulated. | Traceability needs one name. | Group picks one name and updates the other files. | Fixed. Payment pool renamed to "Payment gateway (sandbox)" (Mackenzie, PR #47). |
| F2 | PayPal (A1) is only in the i* SR. The strategic BPMN, the payment BPMN and the payment form have no PayPal. The payment scope says the sandbox choice (PayPal or Stripe) is for the team to decide. | An i* alternative that nothing else shows. | Mark PayPal out of scope in the SR, or add it to the BPMN and form. | Recorded. PayPal (A1) is strategic/i* only for Sprint 2; the card sandbox is the implemented path. |
| F3 | The email-or-phone branch and "Every producer can be reached" are only in the strategic BPMN. The payment BPMN has one "Notify producer" path. | The reachability trade-off in the SR has no operational behaviour. | Say in the SR or the README that Sprint 2 only models the platform path, or add the branch. | Recorded. The email/phone branch and "Every producer can be reached" are strategic-only for Sprint 2. |
| F4 | The 48-hour notice is in the strategic BPMN as a check and in `logic.js` as `LEAD_TIME_HOURS`. The payment BPMN task does not mention it. | A reader of the BPMN cannot see it. | Name it in the task, or add a note to the BPMN. | Fixed. A text annotation on "Notify producer" shows the 48-hour notice (`LEAD_TIME_HOURS`) (Mackenzie, PR #47). |
| F5 | Handover is not in the operational or Camunda models. Checkout only picks a method per producer. The payment scope puts physical delivery out of scope. SR items affected: Order handed over, Customer's delivery or collection time, and the two producer handover dependencies (#12, #13). | Four SR items trace only to the strategic BPMN. | Group decision: keep them as strategic-only, or mark them out of scope for Camunda in the SR notes. | Recorded. Handover is strategic-only; physical delivery is out of scope for Camunda in Sprint 2. |
| F6 | The strategic BPMN has a payment status check and a pending path. The payment BPMN uses retries and no status check. The simulated service returns SUCCESS only (declined is Sprint 3). | Dependencies #7 and #8 are only partly or not traced. | Record as known gaps until Sprint 3, or change the SR to match. | Recorded. The payment BPMN retries 3 times, then "Flag for administrator to check payment status", "Tell customer payment is pending", and ends at "Order held until payment is confirmed", matching the strategic pending path (Mackenzie, PR #47). The simulated service now returns DECLINED and UNAVAILABLE as well as SUCCESS (T24, Rohan), and a declined payment goes to the `payment-declined` form. The status check is done by an administrator, not by an automated status call. Final design: proposed by Rohan and agreed by Hamza in the group chat (9 to 10 Dec 2026). Dependency #8 stays "partly traced" for the same reason. |
| F7 | Two stock files exist (`camunda/shared/stock.json` and `camunda/payment/workers/stock.json`). Nothing models the producer updating stock. The README says unifying them is Sprint 3. | Dependency #14 has no operational step. | Unify the files in Sprint 3. Decide if "Up-to-date stock levels" stays in the SR. | Fixed. `update-stock` now reads and writes `camunda/shared/stock.json`, the same file as the stock check; the old `payment/workers/stock.json` was removed (Mackenzie, PR #47). Tested: after a paid order, the next checkout sees the reduced stock. Still open: nothing models the producer updating stock (Sprint 3 / Task 2). |
| F8 | The SR has no "Update stock" task, but both BPMN levels and Camunda do it. The amend step is a user task with no form, and the payment BPMN uses a `payment-declined` form that is not in the repo. | The SR and the models do not match. Two forms are not built. | Add "Update stock" to the SR. Forms are already Sprint 3 items. | Fixed. "Update stock" task added to the SR (Hamza). `payment-declined.form` is in the repo (PW6c, Rohan). `amend-basket.form` is in the repo and linked to [Task_AmendBasket] (PW6d, Yunus, PR #57). |
| F9 | `istar/` still has the old SD (`strategic-dependency.txt/.svg`, PW1) with different actors ("Digital Marketplace", "Payment Service", "Inventory System", "Local Producer") and 7 dependencies. `istar/README.md` lists files that are not in the folder (`SD.png`, `source/`, `istar-UC2-analysis.md`). | Two SD models blur who did PW1, and the SD does not match the SR or the BPMN names. | Group decides which SD stays. Fix the README to list only what exists. | Fixed. The old SD was replaced in Sprint 2 (Tahmid, PR #46). T22 (SCRUM-48, PR #62, Tahmid) then collapsed all four actors with no internal elements. The agreed actor names are used. `SD.txt` and `SD.svg` hold the same 15 dependencies (checked 10 Dec). `istar/README.md` lists only files that exist (Hamza). |
| F10 | The root README calls `bpmn/BPMN sprint 2.bpmn` strategic, but it contains service tasks, timers and retries, which is operational detail. The checkout and payment files are not linked (T18). The `bpmn/README.md.` file name has a trailing dot and `BPML sprint 1.bpmn` looks like a typo. | The level names are unclear. | Group confirms the labels. Rename the two files. | Fixed. Renamed `bpmn/README.md.` to `README.md` and `BPML sprint 1.bpmn` to `BPMN sprint 1.bpmn`, and linked T14 in the root README (Rohan). The checkout and payment BPMN are now linked: the checkout end event "Order ready for payment" was replaced by the call activity [Call_PaymentOrderProcessing], followed by the end event [EndEvent_CheckoutPaymentFinished] "Checkout and payment finished" (Hamza, T18). Run in Camunda in PW9. |
| F11 | Data store names differed between the BPMN levels ("Orders" and "Products" in the payment and checkout BPMN, "Stock levels" in the strategic BPMN). | Traceability needs one name per store. | Use "Order records" and "Stock levels" everywhere. | Fixed. All levels now use "Order records" and "Stock levels" (Mackenzie PR #47, Yunus SCRUM-19 PR). |
| F12 | The expanded Customer, Producer and Payment gateway in the SR (T20) have 22 elements. 7 are strategic-only: Receive or collect the food, Prepare the products, Order handed over to the customer, Deliver to customer (A4), Hand over at the farm (A3), Update stock levels, Look up the payment. Browsing and the basket are now in the checkout process (US11, PR #57). Handover is physical and out of Camunda scope, and no Sprint 3 item covers it. A4 (the producer delivers) is not in the case. | These SR steps have no operational model. | Keep them as strategic-only for Sprint 2. Confirm A4 with the group. | Recorded. Strategic-only in the final models (Hamza, T20, T21). |
| F13 | The SD has 15 dependencies and the SR has 14. "Stock issue information" (Customer depends on Marketplace) is only in the SD, added in T22. Four dependum names also differ only in capital letters between the SD and the SR: Payment Details, Payment Status, Payment Request and Order Details (SD) against Payment details, Payment status, Payment request and Order details (SR). | A reader comparing the two models sees a different number of dependencies. | Add the dependency to the SR, or record that it is SD-only. | Recorded. `istar/README.md` section 5 says it was added in T22 and the SR was not changed. The BPMN side is traced (row 15). Optional: add it to the SR and make the four names match. |
 
## 6. Summary

- All 4 i* actors trace into the BPMN and Camunda files, with matching names. The SD now uses the same four names (T22).
- Of the 14 SR dependencies: 9 traced (#1, #2, #4, #5, #6, #7, #9, #10, #11), 2 partly (#3, #8) and 3 not traced (#12, #13, #14). The 15th, in the SD only, is traced (F13).
- The 22 elements inside the expanded Customer, Producer and Payment gateway: 10 traced, 5 partly (3 at pool level only) and 7 not traced (strategic-only, F12).
- Of the 13 findings: 7 fixed (F1, F4, F7, F8, F9, F10, F11) and 6 closed by a recorded decision (F2, F3, F5, F6, F12, F13). None are open.
- The recorded decisions need no model change. F6 is the payment status check: the final design is that an administrator checks it (see F6 for who agreed).
- T18 is in the checkout BPMN ([Call_PaymentOrderProcessing]) and ran end to end in PW9 (evidence in `camunda/evidence/t18-call-activity/` and `camunda/evidence/pw9/`).
- This check was repeated after T22 and T25 merged. Nothing is waiting on another task.

AI was used in an assistive role in preparing this document.