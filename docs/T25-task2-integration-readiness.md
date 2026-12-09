\# T25 – Task 2 Integration Readiness



\*\*Project:\*\* Local Food Marketplace – Use Case 2  

\*\*Jira:\*\* SCRUM-50  

\*\*Author:\*\* Tahmid Ahmed  

\*\*Date:\*\* 9 December 2026



\## 1. Purpose



Task 1 demonstrates the customer multi-vendor checkout and payment process using Camunda 8 and Node.js. Task 2 will use the tested business rules, process flows, data contracts and exception handling as the basis for a Django web application.



The existing workers provide a reference for implementing the equivalent functionality in Python and Django.



\## 2. Process integration



The checkout process (`checkout-stock-validation.bpmn`) calls the payment process (`PaymentOrderProcessing`) through the call activity implemented in T18.



The connected process starts when the customer begins shopping. The customer browses products, builds a basket, checks stock, reviews the order and confirms the purchase. The payment process then handles payment, order processing, stock updates, commission calculation and producer notifications.



Checkout passes `basketId`, `customerId`, `items`, `producerOrders` and `orderTotal` into payment.



PW9 recorded eight successful automated end-to-end scenarios and 34 passing unit tests. These provide a baseline for Task 2 testing.



\## 3. Camunda service tasks to Django services



The following table proposes how each existing job type could be implemented in Django.



| Camunda job type | Proposed Django implementation |

|---|---|

| `check-stock` | Stock validation service that checks quantities, availability and seasonality. |

| `list-products` | Product catalogue query and search endpoint. |

| `identify-producers` | Basket service that groups items by producer and calculates subtotals. |

| `determine-delivery` | Service that retrieves delivery or collection options and calculates the order total. |

| `notify-stock-issue` | Validation messages displayed on the basket page. |

| `notify-checkout-failed` | Error handling that asks the customer to try again later. |

| `request-payment` | Payment gateway integration service. |

| `create-order` | Order creation service using a unique order ID. |

| `split-order-by-producer` | Service that creates separate producer orders containing only their own items. |

| `update-stock` | Transactional inventory update service. |

| `calculate-commission` | Service that calculates gross amounts, 5% commission and net producer amounts. |

| `notify-producer` | Notification service providing order details and at least 48 hours' notice. |

| `send-order-confirmation` | Customer confirmation page and notification service. |

| `flag-payment-for-admin` | Admin review queue for unresolved payments. |

| `notify-customer-payment-pending` | Customer notification and pending-payment status page. |



Business rules should remain separate from web views so they can be independently unit tested.



\## 4. Camunda forms to Django web pages



| Camunda form ID | Proposed web page |

|---|---|

| `browse-products` | Product catalogue, search and basket page. |

| `amend-basket` | Basket editing page showing stock problems. |

| `review-order` | Order summary, producer breakdown, delivery or collection options and confirmation. |

| `enter-payment-details` | Secure payment page using gateway tokenisation. |

| `payment-declined` | Payment failure page with retry and cancellation options. |



Django should validate submitted data on the server rather than relying only on browser validation.



\## 5. Data and database design



Task 1 uses shared JSON files. Task 2 should replace these with persistent database records.



| Existing data source | Proposed Django model |

|---|---|

| `camunda/shared/products.json` | Product |

| `camunda/shared/stock.json` | Stock |

| `camunda/shared/producers.json` | Producer |

| Basket data | Basket and BasketItem |

| Marketplace order | Order and OrderItem |

| Producer order data | ProducerOrder and ProducerOrderItem |

| Payment results | Payment |

| Producer amounts and commission | CommissionRecord |



The main process variables to preserve are:



| Variables | Purpose |

|---|---|

| `basketId`, `customerId` | Identify the basket and customer. |

| `products`, `searchTerm`, `items` | Product browsing, search and basket contents. |

| `allInStock`, `stockAvailable`, `stockIssues`, `stockMessages` | Stock validation results and customer messages. |

| `continueCheckout`, `orderConfirmed` | Customer decisions during checkout. |

| `producerOrders`, `orderTotal` | Producer breakdown, subtotals, delivery options and total price. |

| `paymentMethod`, `paymentToken`, `paymentStatus` | Payment request and result. |

| `orderId`, `orderStatus` | Order identification and processing status. |

| `stockUpdates` | Updated inventory quantities. |

| `producerAmounts`, `marketplaceCommission` | Producer net amounts and marketplace commission. |

| `confirmationSent` | Customer confirmation status. |



Monetary calculations should preserve the existing whole-pence approach or use Django decimal fields to avoid rounding errors.



\## 6. Simulated functionality and Task 2 requirements



| Task 1 implementation | Task 2 requirement |

|---|---|

| Simulated payment service using test tokens. | Integrate the required payment gateway sandbox securely. |

| JSON files for products, producers and stock. | Persistent database with transactional updates. |

| Customer and producer notifications logged by workers. | Implement actual notification delivery and record its status. |

| Customer identified by `customerId`, without login. | User accounts, authentication and role-based access. |

| Camunda forms and process variables. | Django pages, server-side validation and persistent order state. |

| Payment pending cases logged for administrator review. | Administrator interface for reviewing and resolving pending payments. |



The current payment service uses `tok\_visa\_test`, `tok\_declined` and `tok\_unavailable` to simulate different outcomes. Task 2 should retain equivalent test scenarios without storing real card details.



\## 7. Risks and open points



| Risk or open point | Proposed Task 2 action |

|---|---|

| Timestamp-based order IDs may collide when orders are created simultaneously. | Use UUIDs and database uniqueness constraints. |

| Stock may change between checkout and successful payment. | Reserve stock at checkout using database transactions and release reservations when appropriate. |

| Repeated payment requests could cause duplicate processing. | Use idempotency keys and check payment status before repeating a charge. |

| The 5% commission is currently deducted from the producer's subtotal. | Confirm the commission rule with the module team. |

| Checkout uses the same final end event for different payment outcomes, as recorded in PW9. | Display the actual payment and order status to the customer. |

| Producer notifications must provide at least 48 hours' notice. | Validate required-by dates and record notification delivery. |

| Weekly producer settlements (US12) are deferred. | Retain as a future backlog item rather than treating them as implemented functionality. |



\## 8. Conclusion



Task 1 provides a tested foundation for Task 2. The connected checkout and payment processes, existing business rules and PW9 test scenarios can guide the Django implementation.



The main priorities are persistent data storage, secure payment integration, stock consistency, user authentication and reliable notifications.



\## References



\- `camunda/checkout/README.md`

\- `camunda/payment/README.md`

\- `camunda/payment/workers/README.md`

\- `camunda/stock-service/README.md`

\- `camunda/payment-service/worker.js`

\- `docs/PW9-end-to-end-testing.md`



AI was used in an assistive role in preparing this document. It was reviewed by our team and changes were made.

