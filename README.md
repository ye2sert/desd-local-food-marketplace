# desd-local-food-marketplace

UFCFTR-30-3 Distributed and Enterprise Software Development – Task 1
Bristol Regional Food Network – Digital Marketplace

**Project board (Jira):** https://live-team-oq9nzy44.atlassian.net/jira/software/projects/SCRUM/boards/1
**Current sprint:** Sprint 3 – Final implementation, integration and in-class demonstration (19 Nov – 10 Dec 2026)
**Final demonstration:** Monday 25 January 2027 (venue and schedule to be announced by the module team)

*Jira access is by invitation. Viewer access has been granted to the module team (Kun Wei, Khoa Phung and Dilshan Jayatilake).*

## Use case

**Use Case 2: Customer Multi-Vendor Order, Checkout and Payment.**
A customer buys products from one or more local producers in a single order. The system checks stock, processes payment through a simulated payment service, updates inventory, notifies producers and calculates the marketplace's 5% commission.

## Proposed functionalities

1. **Checkout & Stock Validation** – covers the multi-vendor basket, stock checks at checkout, amending orders when stock is insufficient, grouping by producer with delivery or collection arrangements, and order confirmation.
2. **Payment & Order Processing** – covers payment through a simulated external service, declined payments with retry, payment service unavailability, splitting the order by producer, inventory updates, producer notification and the 5% commission.

## Team

| Member | Role |
|---|---|
| Hamza Mohammed | Strategic BPMN & integration |
| Tahmid Ahmed | Business analysis & stock service |
| Yunus Sert | Checkout & Stock Validation |
| Mackenzie Sawers | Payment & Order Processing |
| Rohan Sami | Product owner / project management, payment service |

## Repository structure

| Folder | Contents |
|---|---|
| `bpmn/` | Strategic BPMN models (Sprint 1 and Sprint 2) and an early checkout draft |
| `istar/` | i* Strategic Dependency (SD) and Strategic Rationale (SR) models |
| `camunda/checkout/` | Checkout & Stock Validation process, browse, amend-basket and review forms, test data and workers |
| `camunda/payment/` | Payment & Order Processing process, payment and payment-declined forms, and workers |
| `camunda/payment-service/` | Simulated payment service worker (`request-payment`) |
| `camunda/stock-service/` | Stock check service worker (`check-stock`) |
| `camunda/shared/` | Data shared by the workers: the product catalogue (`products.json`, shown in the browse form), stock levels (`stock.json`, read by the stock check and updated by payment's `update-stock`) and producer delivery methods. Running the flow changes `stock.json`, so run `git restore camunda/shared/stock.json` before committing |
| `camunda/evidence/` | Screenshots and data showing the processes running, one folder per owner |
| `docs/` | Stakeholder, business process, traceability, functionality scope, LESR evaluation (PW7), end-to-end testing (PW9) and Task 2 integration readiness (T25) documents |
| `project-management/` | Sprint plans, Jira screenshots and the signed contribution matrix |

## Running locally

We use **Camunda 8** for process automation. To run the processes on your own machine:

### 1. Start Camunda
1. Install **Java 21**.
2. Download **Camunda 8 Run 8.10.9** for your OS ([download page](https://docs.camunda.io/docs/self-managed/quickstart/developer-quickstart/c8run/install-start/)) and extract it.
3. In the extracted `c8run-8.10.9` folder, start Camunda with `./start.sh` (Windows: `.\c8run.exe start`). Stop it with `./shutdown.sh` (Windows: `.\c8run.exe stop`).
4. Open **Operate** at http://localhost:8080/operate and **Tasklist** at http://localhost:8080/tasklist. Log in with `demo` / `demo`.

### 2. Open and deploy processes
1. Install **Camunda Desktop Modeler 5.52.0** ([download page](https://camunda.com/download/modeler/)).
2. Open a `.bpmn` or `.form` file from the `camunda/` folder.
3. Click the **rocket icon** to deploy to the local **c8run** cluster (authentication: None), then the **play icon** to start an instance.

### 3. Start the workers
Install **Node.js**, then start each worker in its own terminal from the repository root:

| Worker | Commands |
|---|---|
| Stock service | `cd camunda/stock-service && npm install && node camunda-worker.js` |
| Checkout workers | `cd camunda/checkout/workers && npm install && node worker.js` |
| Payment service | `cd camunda/payment-service && npm install && node worker.js` |
| Payment & order processing workers | `cd camunda/payment/workers && npm install && node worker.js` |

Leave all four running.

### 4. Run the whole flow
Checkout and payment are linked by a call activity (T18), so one order runs from start to finish from a single start.

1. Deploy `camunda/checkout/checkout-stock-validation.bpmn` with `camunda/checkout/browse-products.form`, `camunda/checkout/amend-basket.form` and `camunda/checkout/review-order.form`.
2. Deploy `camunda/payment/payment-order-processing.bpmn` with `camunda/payment/enter-payment-details.form` and `camunda/payment/payment-declined.form`.
3. Run `git restore camunda/shared/stock.json` so stock starts from the committed values.
4. Start **only the checkout process**, with the variables in `camunda/checkout/test-data/sample-basket.json`.
5. In Tasklist, open **Browse or search products**: the basket is already filled, so complete the task. Then open **Review and confirm order**, tick the confirmation box and complete the task.
6. The call activity **Payment & Order Processing** starts the payment process automatically. In Tasklist, open **Enter payment details**, choose a payment method, keep the sandbox token `tok_visa_test` and complete the task.
7. In Operate, the checkout instance has one called instance (Called Instances, View All) and ends at **Checkout and payment finished**. The payment instance completes with `paymentStatus`, `transactionId`, `producerAmounts` and `marketplaceCommission`.

To see the payment exception paths, use the token `tok_declined` (the customer can retry or cancel) or `tok_unavailable` (the payment is retried, then flagged for an administrator and the order is held). Recorded runs are in [`camunda/evidence/`](camunda/evidence/), and the full set of end-to-end scenarios is in [`camunda/evidence/pw9/`](camunda/evidence/pw9/).

`camunda/payment-service/payment-test.bpmn` is a small test process for the payment service on its own and is not part of the full flow.

### 5. Run the unit tests
From the repository root:
```bash
(cd camunda/checkout/workers && node --test)
(cd camunda/payment/workers && node --test)
(cd camunda/payment-service && node --test)
(cd camunda/stock-service && node --test)
```

### 6. Run the automated end-to-end test
With Camunda and all four workers running, run `node camunda/e2e/run-e2e.js` from the repository root. It deploys both processes and all five forms, runs every scenario (happy path, insufficient stock, payment declined, payment service unavailable and stock service unavailable) and writes the results to `camunda/evidence/pw9/`. See [`camunda/e2e/README.md`](camunda/e2e/README.md).

## Key documents

- [Sprint 1 plan](project-management/sprint-1-plan.md)
- [Sprint 2 plan](project-management/sprint-2-plan.md)
- [Sprint 3 plan](project-management/sprint-3-plan.md)
- [Product backlog (Jira)](https://live-team-oq9nzy44.atlassian.net/jira/software/projects/SCRUM/boards/1/backlog)
- [Camunda evidence](camunda/evidence/)
- [Checkout Sprint 3 evidence: browse, amend and exception paths](camunda/evidence/checkout-sprint3/)
- [End-to-end testing (PW9)](docs/PW9-end-to-end-testing.md) and [its evidence](camunda/evidence/pw9/)
- [Traceability check (T14)](docs/T14-Traceability-check.md)
- [Task 2 integration readiness (T25)](docs/T25-task2-integration-readiness.md)
- [LESR evaluation (PW7)](docs/PW7-LESR-evaluation.md)
- [Contribution matrix (signed)](project-management/Contributions_Matrix_Group.pdf)

*AI was used in an assistive role throughout this document. It was reviewed by our team and changes were made.*
