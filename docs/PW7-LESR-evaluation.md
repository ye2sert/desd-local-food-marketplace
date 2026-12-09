# LESR – Legal, Ethical, Social and Professional Responsibilities

**Project:** Bristol Regional Food Network – Digital Marketplace (Use Case 2: multi-vendor checkout and payment)
**Owner:** Rohan | **Sprint:** 3 (SCRUM-23) | **Points:** 3

The purpose of this document is to list the legal and ethical and social and professional responsibilities for our checkout/payment process and their implementation in our Camunda 8 solution. The responsibilities were derived by looking at the process steps and the stakeholders from T3 and the process variables used in one complete execution of the process. We also looked at the exception flows of payment declined/payment service unavailable and out of stock because these are the most critical points where we might fail our customers and producers.

## Summary

| # | Responsibility | Type | Status |
|---|---|---|---|
| L1 | No card data collected | Legal | Implemented |
| L2 | Data minimisation | Legal | Implemented |
| L3 | Clear total and confirmation before paying | Legal | Implemented |
| L4 | Sandbox-only payments | Legal / Professional | Implemented |
| E1 | Honest information when payment fails | Ethical | Implemented |
| E2 | No payment for goods we can't supply | Ethical | Partly |
| E3 | Fair and exact payment to producers | Ethical | Implemented |
| E4 | Producers only see their own orders | Ethical / Legal | Implemented |
| E5 | Human oversight when automation fails | Ethical | Implemented |
| S1 | Supporting local producers | Social | Implemented |
| S2 | Accessible plain-language forms | Social / Legal | Partly |
| P1 | Tested and reviewed work | Professional | Implemented |
| P2 | Honest declaration of AI use | Professional | Implemented |

## Traceability

Each responsibility traces back to an actor and an element in our i* SR model, a requirement in the Use Case 2 brief or the case study, and the step in our operational BPMN where it is handled.

| # | i* actor and SR element | Requirement it comes from | BPMN step |
|---|---|---|---|
| L1 | Customer: "Enter payment details"; Payment gateway (sandbox): "Payment details", "Take card payment" | UC2: "Payment is submitted to an external or simulated payment service" (UFCFTR-30-3 Module Team, 2026a) | "Enter payment details" → "Request payment" (payment BPMN) |
| L2 | Customer, Producer (one of 40 SMEs): "Order details" | Case study: "All financial transactions must comply with current data protection and financial services regulations" (UFCFTR-30-3 Module Team, 2026b) | Data passed from "Browse or search products" through the call activity "Payment & Order Processing" into the payment process, as far as "Notify producer" (both BPMNs, linked by T18) |
| L3 | Customer: "Review and confirm the purchase", "Confirm the purchase", "Delivery or collection time" | UC2: "The customer reviews the order and confirms the purchase"; case study: "clear communication about individual supplier responsibilities, delivery arrangements, and collection procedures" | "Determine delivery or collection arrangements" → "Review and confirm order" → "Order confirmed?" (checkout BPMN) |
| L4 | Payment gateway (sandbox): "Handle payment requests (sandbox)", "Payment decision made" | UC2: "students should use a sandbox or simulated payment service rather than a live payment system" | "Request payment" (payment BPMN) |
| E1 | Customer: "Payment status"; Payment gateway (sandbox): "Decline the payment", "Payment approved or declined" | UC2: "If payment is declined, the customer is informed and given the opportunity to retry" | "Payment declined – retry or cancel?" → "Customer choice?"; "Tell customer payment is pending" (payment BPMN) |
| E2 | Customer: "Amend basket (if items are short)"; Local Food Marketplace: "Check stock", "Amend the order", "Update stock" | UC2: "If an item is unavailable or there is insufficient stock, the customer is informed and asked to amend the order" | "Check stock for each item" → "All items in stock?" → "Inform customer of stock issue" → "Amend basket" (checkout BPMN); "Update stock" (payment BPMN) |
| E3 | Producer, Local Food Marketplace: "Calculate producer amounts and 5% commission" | UC2: "calculate the amount attributable to each producer and calculate the marketplace's 5% commission" | "Calculate producer amounts and 5% commission" (payment BPMN) |
| E4 | Producer: "Read the order", "Show order in producer's list"; Local Food Marketplace: "Create and split order" | UC2: "separates it into the relevant producer-specific order elements" | "Split order by producer" → "Notify producer" (payment BPMN) |
| E5 | Customer, Local Food Marketplace: "Payment decision made" | UC2: "If the payment service is temporarily unavailable, the process should follow an appropriate exception or retry path rather than simply terminating" | "Service unavailable" → "Increment retry count" → "Retries left?" → "Wait 10s before retry" → "Flag for administrator to check payment status" (payment BPMN) |
| S1 | Producer (one of 40 SMEs): softgoal "Producer gets adequate notice (48 hours) (A2)" | Case study: "adequate lead time (minimum 48 hours)" | "Notify producer" (payment BPMN); "Check stock for each item" (checkout BPMN) |
| S2 | Customer, Producer | Case study: producers' "technical capabilities… vary considerably" | All user tasks with forms: "Browse or search products", "Amend basket", "Review and confirm order", "Enter payment details", "Payment declined – retry or cancel?" |
| P1 | All actors | Assessment brief: "a complete and auditable GitHub/GitLab repository" (UFCFTR-30-3 Module Team, 2026c) | Whole of both processes |
| P2 | All actors | Assessment brief: AI-generated models are treated as plagiarised, and AI use in code must be clearly outlined (UFCFTR-30-3 Module Team, 2026c) | Not a process step |

## Legal

| # | Law | What we did | Evidence |
|---|---|---|---|
| L1 | PCI DSS (PCI Security Standards Council, 2024) | Any system that processes card numbers must conform to PCI DSS requirements, which is why we decided not to collect any card details in the system at all. In the payment form there are no fields for the card number, expiry date, CVV or name – only the method and the payment token, like the one a payment processor would return. | `camunda/payment/enter-payment-details.form`, `camunda/evidence/payment-service/t24-01-token-success.png` |
| L2 | UK GDPR Articles 5 and 25, Data Protection Act 2018 | The process has the information required to deliver the order only. A customer appears in the process only as an ID, for example `CUST-207`, so there is no customer's name, email or address in the process and no customer details get forwarded to the producers. | `camunda/evidence/full-run/full-run-05b-final-variables.json` |
| L3 | Consumer Rights Act 2015, Consumer Contracts Regulations 2013 | On the review form there is the list of the products ordered together with the producer and the delivery method and also the total cost of the order. The confirmation checkbox has to be ticked before making the payment. So the customer always knows what they are paying for. | `camunda/checkout/review-order.form`, `camunda/evidence/checkout/checkout-04-review-form.png` |
| L4 | Taking payments lawfully | Payments run through our sandbox payments service, where the result depends on test tokens, and users are warned not to use a real card number on the payment form. This way, we ensure that there is no risk of taking real money during system development and testing. | `camunda/payment-service/payment.js`, `payment.test.js`, `camunda/evidence/payment-service/README.md` |

Payment data and personal data are the two biggest legal risks in a checkout process, so we designed them out instead of trying to protect them. A real card number never enters our system, which keeps our PCI DSS scope to a minimum, and the provider would hold the card details. The customer ID is still personal data under GDPR, because it can be linked back to a person, but it is pseudonymised and only used where it is needed.

## Ethical

| # | Principle | What we did | Evidence |
|---|---|---|---|
| E1 | Honesty with customers | When the payment is declined, the user sees the exact amount and the reason behind the decline together with information that their order has been kept open for re-submission or cancellation. On payment service outage, users are informed about the pending status of the payment and held order, which will not leave them confused about the payment situation. | `camunda/payment/payment-declined.form`, `camunda/evidence/payment-declined-form/pw6c-01-declined-form.png`, `camunda/evidence/payment-service/t24-06b-unavailable-retries-in-operate.png` |
| E2 | Not charging for what we can't supply | Stock is checked before requesting payment from a user, any unavailability of goods is explained to them, and they have an opportunity to update their order. The stock is updated only on successful payment and cannot become negative, although two customers buying the last item at once is not yet handled (see Critical evaluation). | `camunda/checkout/amend-basket.form`, `camunda/evidence/checkout-sprint3/s3-05-amend-basket-stock-problem.png`, `camunda/evidence/checkout/checkout-06-out-of-stock.png`, `reduceStock` in `camunda/payment/workers/logic.js` |
| E3 | Fairness to producers | The 5% commission is calculated per producer in whole pence, and the code checks that producer amounts plus commission equal the order total exactly. | `calculateCommission` in `logic.js`, `logic.test.js` |
| E4 | Privacy between producers | Order splitting and notifications are filtered by `producerId`, so each producer only sees their own items. | `logic.js`, `camunda/evidence/full-run/full-run-06d-payment-workers.png` |
| E5 | Human oversight | After three failed attempts, the payment is flagged for an administrator instead of failing silently. | `camunda/payment/payment-order-processing.bpmn`, `camunda/evidence/payment-service/t24-06b-unavailable-retries-in-operate.png` |

The happy path is straightforward. The issue is the ethics of the failure paths. All the failure paths in our system either inform the customer of their situation, offer them a choice or escalate to a human. As producers are small business owners, the accuracy of payment to the penny and confidentiality of orders between producers is as important as getting the order right.

## Social and professional

| # | Responsibility | What we did | Evidence |
|---|---|---|---|
| S1 | Supporting local producers | Producers get at least 48 hours' notice, out-of-season products are rejected, and each producer keeps its own delivery or collection method. | `LEAD_TIME_HOURS` in `logic.js`, `camunda/evidence/stock-service/05_Seasonal_Availability.png` |
| S2 | Accessibility (Equality Act 2010; W3C, 2023) | Every input is labelled, required fields are validated, standard controls are used and the wording is plain. Not yet tested with a screen reader. | All `.form` files in `camunda/` |
| P1 | Competence and integrity (BCS, 2022) | Work is unit tested, reviewed in pull requests and traced from the models to the implementation. Our documents say clearly what is simulated. | `node --test` results in the evidence folders, GitHub PRs, `docs/T14-Traceability-check.md` |
| P2 | Honesty about AI use | AI help is declared in the files where it was used, and our models were drawn by their owners. | AI notes in code and documents |

The aim of the market is to help local food producers, so the system is based on their limitations (notice period, season, pick up at farm shop etc.) rather than treating them like a warehouse. Professionally, we followed the BCS Code of Conduct in stating only what has been demonstrated and in being transparent about simulation and AI usage.

## Critical evaluation

Some of our decisions lead to new issues, and some of our "implemented" features only partly work.

**Use of payment provider (L1, L4).** By not handling card information ourselves, we keep our PCI DSS scope to a minimum. This means that we rely completely on the payment provider. If the payment provider is not available, there is no way to pay for orders (hence the need for the unavailable path, E5). In practice, we would also have to select a PCI DSS compliant payment provider, pay for its services and be bound to it.

**Cost of retries (E1, E5).** Retries make sure the order is not lost, but at the expense of the customer's waiting time. Each attempt can wait up to 30 seconds for an answer, with 10 seconds between attempts, so in the worst case the customer has to wait nearly two minutes before they are told the payment is pending. Also, the administrator flag is only as good as the person checking it. "Flag for administrator to check payment status" is a service task that creates a log entry, not a task given to someone, so in our implementation a stuck order might not be noticed. In reality, this should be a user task for an administrator with a time limit.

**Two customers and the last item (E2).** Stock is checked at checkout but only reduced after a successful payment. If two customers check out the last item at the same time, both pass the stock check and both pay, and then `reduceStock` fails for the second order because it does not allow negative stock. This results in a customer paying for something we cannot deliver. This is exactly the problem E2 tries to avoid, so we mark it as only partly implemented. In reality, we should either reserve stock at checkout (checkout already expires after 30 minutes, which would suit a reservation) or refund automatically if the stock update fails.

**Commission payment (E3).** Deducting the 5% from producers keeps pricing simple for customers, but puts the burden on small producers with low profit margins, which is exactly the group the network wants to help. If the commission was added to the customer's price, it would be fairer for producers, but local food would become more expensive than buying directly. Our calculation is correct in both cases, but whether the model is fair is a question for the network. Producers should clearly see the deduction in their accounts.

**First things to improve.** We would start with E2, since it is the only place where a customer can lose money without getting anything in return, which affects both their consumer rights and their confidence in the marketplace. Token retention and the lack of a privacy notice are important for GDPR compliance, but they don't harm anyone directly in the way that charging for undeliverable goods does.

## Gaps

| Gap | Why it matters | What a real system would need |
|---|---|---|
| Payment token kept in process history | GDPR storage limitation | Remove it after confirmation and set a history retention period |
| No privacy notice at checkout | GDPR transparency | Link a privacy notice from the review form |
| No Strong Customer Authentication | Payment Services Regulations 2017 | Use the provider's hosted payment page or 3-D Secure |
| No allergen information | Food sold online needs allergen information before purchase (Food Standards Agency, no date) | Add allergen data and show it on the review form |
| Delivery charges not in the total | Total price must include delivery | Add delivery costs to `orderTotal` |
| Accessibility not tested | Equality Act 2010 | Test with a screen reader and a WCAG checker |
| No weekly settlement or audit trail for producers | Case study: "weekly payment settlements with transparent audit trails suitable for tax reporting" | Store producer amounts and commission per order and settle weekly (Task 2) |
| No legal or ethical softgoals in our SR model (e.g. customer data protected, payments secure, producers paid fairly) | The SR's only softgoals are about producers ("Producer gets adequate notice (48 hours)", "Every producer can be reached"). The legal and ethical concerns that drive our design are not visible in the i* models, which weakens traceability from stakeholders to LESP decisions | Add them as softgoals in the SR so their effect on tasks can be modelled |
| Two customers can buy the last item at the same time | The second customer pays but the stock update fails (Consumer Rights Act 2015, E2) | Reserve stock at checkout, or refund automatically if the stock update fails |
| Administrator flag is a log entry, not an assigned task | A held order could be missed | Make it a user task for an administrator in Tasklist, with a time limit |
| Commission model not confirmed | Transparency to producers and customers | Agree it and show it clearly |

## References

BCS, The Chartered Institute for IT (2022) *Code of conduct for BCS members*. Available at: https://www.bcs.org/media/2211/bcs-code-of-conduct.pdf (Accessed: 4 December 2026).

*Consumer Contracts (Information, Cancellation and Additional Charges) Regulations 2013* (SI 2013/3134). Available at: https://www.legislation.gov.uk/uksi/2013/3134/contents (Accessed: 4 December 2026).

*Consumer Rights Act 2015*, c. 15. Available at: https://www.legislation.gov.uk/ukpga/2015/15/contents (Accessed: 4 December 2026).

*Data Protection Act 2018*, c. 12. Available at: https://www.legislation.gov.uk/ukpga/2018/12/contents (Accessed: 4 December 2026).

*Equality Act 2010*, c. 15. Available at: https://www.legislation.gov.uk/ukpga/2010/15/contents (Accessed: 4 December 2026).

Food Standards Agency (no date) *Allergen guidance for food businesses*. Available at: https://www.food.gov.uk/business-guidance/allergen-guidance-for-food-businesses (Accessed: 4 December 2026).

*Payment Services Regulations 2017* (SI 2017/752). Available at: https://www.legislation.gov.uk/uksi/2017/752/contents (Accessed: 4 December 2026).

PCI Security Standards Council (2024) *Payment Card Industry Data Security Standard: requirements and testing procedures*. Version 4.0.1. Available at: https://www.pcisecuritystandards.org/standards/pci-dss/ (Accessed: 4 December 2026).

*Regulation (EU) 2016/679 of the European Parliament and of the Council of 27 April 2016 (United Kingdom General Data Protection Regulation)*. Available at: https://www.legislation.gov.uk/eur/2016/679/contents (Accessed: 4 December 2026).

UFCFTR-30-3 Module Team (2026a) *Task 1 – Use Cases*. UFCFTR-30-3: Distributed and Enterprise Software Development. Available at: https://blackboard.uwe.ac.uk (Accessed: 8 December 2026).

UFCFTR-30-3 Module Team (2026b) *Bristol Regional Food Network – Digital Marketplace: Case Study* (v2). UFCFTR-30-3: Distributed and Enterprise Software Development. Available at: https://blackboard.uwe.ac.uk (Accessed: 8 December 2026).

UFCFTR-30-3 Module Team (2026c) *Assessment brief: Task 1*. UFCFTR-30-3: Distributed and Enterprise Software Development. Available at: https://blackboard.uwe.ac.uk (Accessed: 8 December 2026).

W3C (2023) *Web Content Accessibility Guidelines (WCAG) 2.2*. Available at: https://www.w3.org/TR/WCAG22/ (Accessed: 4 December 2026).

*AI was used in an assistive role in writing this document. It was reviewed by our team and changes were made.*