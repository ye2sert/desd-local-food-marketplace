# LESR – Legal, Ethical, Social and Professional Responsibilities

**Project:** Bristol Regional Food Network – Digital Marketplace (Use Case 2: multi-vendor checkout and payment)
**Owner:** Rohan | **Sprint:** 3 (SCRUM-23) | **Points:** 3

This document identifies the legal and ethical and social and professional responsibilities applicable to our checkout and payment process and where each responsibility is implemented in our Camunda 8 solution. We determined the responsibilities by analysing the steps in our process together with the stakeholders from T3 and the data held in process variables during a full run of the process. We examined the exception paths regarding out of stock and payment declined and payment service unavailable since those steps have the highest risk of letting the customers and producers down.

## Summary

| # | Responsibility | Type | Status |
|---|---|---|---|
| L1 | No card data collected | Legal | Implemented |
| L2 | Data minimisation | Legal | Implemented |
| L3 | Clear total and confirmation before paying | Legal | Implemented |
| L4 | Sandbox-only payments | Legal / Professional | Implemented |
| E1 | Honest information when payment fails | Ethical | Implemented |
| E2 | No payment for goods we can't supply | Ethical | Implemented |
| E3 | Fair and exact payment to producers | Ethical | Implemented |
| E4 | Producers only see their own orders | Ethical / Legal | Implemented |
| E5 | Human oversight when automation fails | Ethical | Implemented |
| S1 | Supporting local producers | Social | Implemented |
| S2 | Accessible plain-language forms | Social / Legal | Partly |
| P1 | Tested and reviewed work | Professional | Implemented |
| P2 | Honest declaration of AI use | Professional | Implemented |

## Legal

| # | Law | What we did | Evidence |
|---|---|---|---|
| L1 | PCI DSS (PCI Security Standards Council, 2024) | Any system that processes card numbers must conform to PCI DSS requirements, which is why we decided not to collect any card details in the system at all. In the payment form there are no fields for the card number, expiry date, CVV or name – only the method and the payment token, like the one a payment processor would return. | `camunda/payment/enter-payment-details.form`, `camunda/evidence/payment-service/t24-01-token-success.png` |
| L2 | UK GDPR Articles 5 and 25 | The process has the information required to deliver the order only. A customer appears in the process only as an ID, for example `CUST-207`, so there is no customer's name, email or address in the process and no customer details get forwarded to the producers. | `camunda/evidence/full-run/full-run-05b-final-variables.json` |
| L3 | Consumer Rights Act 2015, Consumer Contracts Regulations 2013 | On the review form there is the list of the products ordered together with the producer and the delivery method and also the total cost of the order. The confirmation checkbox has to be ticked before making the payment. So the customer always knows what they are paying for. | `camunda/checkout/review-order.form`, `camunda/evidence/checkout/checkout-04-review-form.png` |
| L4 | Taking payments lawfully | Payments run through our sandbox payments service, where the result depends on test tokens, and users are warned not to use a real card number on the payment form. This way, we ensure that there is no risk of taking real money during system development and testing. | `camunda/payment-service/payment.js`, `payment.test.js`, `camunda/evidence/payment-service/README.md` |

Payment data and personal data are the two biggest legal risks in a checkout process, so we designed them out instead of trying to protect them. A real card number never enters our system, which means PCI DSS barely applies to us, and the provider would hold the card details. The customer ID is still personal data under GDPR, because it can be linked back to a person, but it is pseudonymised and only used where it is needed.

## Ethical

| # | Principle | What we did | Evidence |
|---|---|---|---|
| E1 | Honesty with customers | When the payment is declined, the user sees the exact amount and the reason behind the decline together with information that their order has been kept open for re-submission or cancellation. On payment service outage, users are informed about the pending status of the payment and held order, which will not leave them confused about the payment situation. | `camunda/payment/payment-declined.form`, `camunda/evidence/payment-declined-form/pw6c-01-declined-form.png`, `camunda/evidence/payment-service/t24-06b-unavailable-retries-in-operate.png` |
| E2 | Not charging for what we can't supply | Stock is checked before requesting payment from a user, any unavailability of goods is explained to them, and they have an opportunity to update their order. The stock is updated only on successful payment and cannot become negative. | `camunda/evidence/checkout/checkout-06-out-of-stock.png`, `reduceStock` in `camunda/payment/workers/logic.js` |
| E3 | Fairness to producers | The 5% commission is calculated per producer in whole pence, and the code checks that producer amounts plus commission equal the order total exactly. | `calculateCommission` in `logic.js`, `logic.test.js` |
| E4 | Privacy between producers | Order splitting and notifications are filtered by `producerId`, so each producer only sees their own items. | `logic.js`, `camunda/evidence/full-run/full-run-06d-payment-workers.png` |
| E5 | Human oversight | After three failed retries, the payment is flagged for an administrator instead of failing silently. | `camunda/payment/payment-order-processing.bpmn`, `camunda/evidence/payment/payment-07-service-down-flagged-log.png` |

The happy path is easy to get right. The ethical risk is in what happens when something goes wrong. That's why every failure path in our process either tells the customer exactly where they stand, gives them the choice, or hands the problem to a person. Producers are small businesses, so being paid to the penny and keeping their orders private from each other matters to them as much as a correct order does.

## Social and professional

| # | Responsibility | What we did | Evidence |
|---|---|---|---|
| S1 | Supporting local producers | Producers get at least 48 hours' notice, out-of-season products are rejected, and each producer keeps its own delivery or collection method. | `LEAD_TIME_HOURS` in `logic.js`, `camunda/evidence/stock-service/05_Seasonal_Availability.png` |
| S2 | Accessibility (Equality Act 2010; W3C, 2023) | Every input is labelled, required fields are validated, standard controls are used and the wording is plain. Not yet tested with a screen reader. | All `.form` files in `camunda/` |
| P1 | Competence and integrity (BCS, 2022) | Work is unit tested, reviewed in pull requests and traced from the models to the implementation. Our documents say clearly what is simulated. | `node --test` results in the evidence folders, GitHub PRs, `docs/T14-Traceability-check.md` |
| P2 | Honesty about AI use | AI help is declared in the files where it was used, and our models were drawn by their owners. | AI notes in code and documents |

The marketplace exists to support local food producers, so the process works around their constraints (notice period, seasons, farm-shop collection) instead of treating them like a warehouse. Professionally, we followed the BCS Code of Conduct by only claiming what we have tested and shown, and by being open about what is simulated and where AI was used.

## Gaps

| Gap | Why it matters | What a real system would need |
|---|---|---|
| Payment token kept in process history | GDPR storage limitation | Remove it after confirmation and set a history retention period |
| No privacy notice at checkout | GDPR transparency | Link a privacy notice from the review form |
| No Strong Customer Authentication | Payment Services Regulations 2017 | Use the provider's hosted payment page or 3-D Secure |
| No allergen information | Food sold online needs allergen information before purchase (Food Standards Agency, no date) | Add allergen data and show it on the review form |
| Delivery charges not in the total | Total price must include delivery | Add delivery costs to `orderTotal` |
| Accessibility not tested | Equality Act 2010 | Test with a screen reader and a WCAG checker |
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

W3C (2023) *Web Content Accessibility Guidelines (WCAG) 2.2*. Available at: https://www.w3.org/TR/WCAG22/ (Accessed: 4 December 2026).


*AI was used in an assistive role in writing this document. It was reviewed by our team and changes were made.*
