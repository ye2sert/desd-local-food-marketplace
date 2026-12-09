# PW9 – automated end-to-end test

Owner: Mackenzie · Jira: SCRUM-25 (PW9), also verifies SCRUM-12 (US7), SCRUM-13 (US8) and T19

`run-e2e.js` tests the linked flow (checkout calls payment through the T18 call activity) on a local Camunda 8 Run. For each scenario it starts a real checkout instance, completes every user task through the Orchestration Cluster REST API (what Tasklist does when a person clicks **Complete**), then checks which end event each process reached, the key variables (`orderTotal`, `marketplaceCommission`, `paymentStatus`, `orderStatus`, `retryCount`) and `camunda/shared/stock.json`. No extra packages are needed (Node 18 or later).

| ID | Scenario | Stories |
|---|---|---|
| T1 | Happy path: browse → stock check → review → pay → producers notified | US1, US2, US5, US6, US9, US10 |
| T2 | Stock reduced by payment is seen by the next checkout | T19 |
| T3 | Insufficient stock → amend → stock re-check → pay | US3 |
| T4 | Insufficient stock → cancel | US3 |
| T5 | Payment declined → retry → success | US7 |
| T6 | Payment declined → cancel | US7 |
| T7 | Payment service unavailable → 3 tries → order held, payment pending | US8 |
| T9 | Stock service unavailable → checkout failed | T26 |

T8 (payment service not responding, 30-second timer) needs a worker stopped by hand, and T10 (30-minute timers) is covered by `camunda/evidence/checkout-sprint3/`. Both are described in `docs/PW9-end-to-end-testing.md`.

## How to run

1. `git restore camunda/shared/stock.json` so stock starts at the agreed values.
2. Start Camunda 8 Run (`./start.sh` in the c8run folder).
3. Start the 4 workers, each in its own terminal:

   ```bash
   cd camunda/stock-service && npm install && node camunda-worker.js
   cd camunda/checkout/workers && npm install && node worker.js
   cd camunda/payment-service && npm install && node worker.js
   cd camunda/payment/workers && npm install && node worker.js
   ```

4. From the repository folder, in a fifth terminal:

   ```bash
   node camunda/e2e/run-e2e.js
   ```

The script deploys both BPMN models and all 5 forms, runs every scenario (about 3 minutes; T7 waits for the retries), prints ✔/✘ for each check, and writes `camunda/evidence/pw9/pw9-results.md` and `pw9-results.json` with the process instance numbers, so each run can be opened in Operate. It puts `stock.json` back to its starting values when it finishes, even if a scenario fails.

Options: `node camunda/e2e/run-e2e.js T5 T7` runs only some scenarios; `--no-deploy` skips deploying.

If a step waits too long, the message names the step that is still active. That usually means the worker for that step isn't running.

*AI was used in an assistive role to write this test. Mackenzie reviewed it, ran it and can explain it.*
