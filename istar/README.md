# i* models for Use Case 2: Customer Multi-Vendor Order, Checkout and Payment

## 1. What is in this folder

| File | What it is |
|---|---|
| `SD.svg`, `SD.txt` | Strategic Dependency model (who relies on whom, for what) |
| `SR.svg`, `SR.txt` | Strategic Rationale model (the reasoning of all four actors, boundaries opened) |
| `README.md` | This file |

Both models were drawn in the piStar tool (iStar 2.0): https://www.cin.ufpe.br/~jhcp/pistar/tool/. The `.svg` files are the exported pictures. The `.txt` files are the saved models. To open one, go to the piStar tool, choose Load Model and pick the `.txt` file. To change a model, edit it in piStar, then save it and export the SVG again.

## 2. Why i* and what it adds to the BPMN

The brief asks for an SD and an SR model showing how stakeholder goals, expectations, responsibilities and dependencies influence the requirements and design. The project path in the brief is: i* models, then strategic BPMN, then operational BPMN, then Camunda automation.

- BPMN says **how work progresses** (sequence, gateways, messages).
- i* says **who needs what from whom, and why an actor chooses one way of working over another**.

An i* dependency is not a BPMN message, and an OR-refinement is not a BPMN XOR gateway. The diagrams do not show order or timing.

## 3. Scope and sources

- **Scope: Use Case 2 only** (customer multi-vendor order, checkout and payment). No other use case is modelled.
- **Evidence:** the assessment case study and the Task 1 use cases and brief. Used here: secure payment for single and multi-vendor orders, the 5% commission, the sandbox requirement (Stripe and PayPal sandboxes), producers needing at least 48 hours' notice, some producers using only email or phone, and producers setting and updating stock quantities.
- **Assumptions:** assumptions are documented in section 7.
- **Lab note:** the Week 12 lab says to use the ProBuild tutorial case. These models use the group's assessment case (Use Case 2) instead.

## 4. Notation: iStar 2.0 (piStar) and how it differs from the lecture

The Week 12 lecture teaches classic i*. The lab says piStar uses iStar 2.0, so the models use iStar 2.0 throughout and the differences are recorded here.

| Idea | Lecture (classic i*) | piStar (iStar 2.0), as used here |
|---|---|---|
| Quality to achieve | Softgoal | Quality (wavy shape) |
| Splitting a task into parts | Task decomposition | AND-refinement link (all parts are required) |
| Alternative ways to reach an end | Means-end | OR-refinement link |
| Resource a task needs | Resource linked to the task | Needed-by link |
| Contribution to a quality | Make, Hurt | Make, Hurt (the tool also offers Help and Break; not used) |
| Dependency | Depender, dependum, dependee, D marker toward the dependee | Same idea |

Shapes: circle is an actor, rounded capsule is a goal, hexagon is a task, rectangle is a resource, wavy shape is a quality.

One iStar 2.0 rule changes the SR: an element that is refined cannot be the depender in a dependency. So dependencies where an actor relies on someone attach to its lowest-level tasks, for example "Take card payment" rather than "Payment taken", and "Go to checkout" for the Customer.

## 5. Strategic Dependency model (SD)

Four actors: **Customer**, **Local Food Marketplace**, **Payment gateway (sandbox)** and **Producer (one of 40 SMEs)**.

All actors are collapsed, with no internal elements. The refined SD model contains 15 actor-level dependencies covering all four dependency types: goal, task, resource and quality.

| Depender | Dependum (type) | Dependee |
|---|---|---|
| Customer | Stock availability confirmed (goal) | Marketplace |
| Customer | Stock issue information (resource) | Marketplace |
| Marketplace | Amend the order (task) | Customer |
| Customer | Delivery or collection time (resource) | Marketplace |
| Marketplace | Confirm the purchase (task) | Customer |
| Customer | Order confirmed (goal) | Marketplace |
| Marketplace | Payment details (resource) | Customer |
| Marketplace | Payment decision made (goal) | Payment gateway |
| Marketplace | Payment status (resource) | Payment gateway |
| Payment gateway | Payment request (resource) | Marketplace |
| Producer | Adequate notice (48 hours) (quality) | Marketplace |
| Producer | Order details (resource) | Marketplace |
| Marketplace | Order prepared for handover (goal) | Producer |
| Marketplace | Hand over order to customer (task) | Producer |
| Marketplace | Up-to-date stock levels (resource) | Producer |

Read each row as: "the depender depends on the dependee for the dependum".

The SD contains only actors and their external dependencies. During Sprint 3, T22 (SCRUM-48) refined the model by removing internal elements, retaining all 14 dependencies from the SR model and adding Stock issue information to represent the customer receiving information about unavailable stock before amending their basket.

The following 14 dependencies attach to internal elements in the existing SR model:

| Dependum | Depender (inside its actor) | Dependee (inside its actor) |
|---|---|---|
| Stock availability confirmed | Customer: Go to checkout | Marketplace: Check stock |
| Amend the order | Marketplace: Check stock | Customer: Amend basket |
| Delivery or collection time | Customer: Receive or collect the food | Marketplace: Order handed over |
| Confirm the purchase | Marketplace: Create and split order | Customer: Review and confirm the purchase |
| Order confirmed | Customer: Receive order confirmation | Marketplace: Confirm order to customer |
| Payment details | Marketplace: Take card payment | Customer: Enter payment details |
| Payment decision made | Marketplace: Take card payment | Payment gateway: Payment approved or declined |
| Payment status | Marketplace: Take card payment | Payment gateway: Look up the payment |
| Payment request | Payment gateway: Check the payment | Marketplace: Take card payment |
| Adequate notice (48 hours) | Producer: Prepare the products | Marketplace: Producer gets adequate notice (48 hours) |
| Order details | Producer: Read the order | Marketplace: Show order in producer's list |
| Order prepared for handover | Marketplace: Arrange delivery | Producer: Prepare the products |
| Hand over order to customer | Marketplace: Arrange collection | Producer: Hand over at the farm |
| Up-to-date stock levels | Marketplace: Stock levels | Producer: Update stock levels |

Stock issue information is an additional SD dependency introduced during T22. The SR model remains unchanged by T22.

## 6. Strategic Rationale model (SR)

The focal actor is the Local Food Marketplace, with its boundary opened. The root task is Process customer order. It is AND-refined into parts that are all required: Check stock, Create and split order, Calculate producer amounts and 5% commission, and Confirm order to customer, plus three goals: Payment taken, Producers notified and Order handed over. Check stock needs the resource Stock levels, and the Marketplace depends on the Producer to keep those stock levels up to date.

Each of the three goals is OR-refined into two ways of reaching it. Payment taken can be met by taking a card payment or a PayPal payment (A1). Producers notified can be met by showing the order in the producer's list or by emailing or phoning the order. Order handed over can be met by arranging delivery or arranging collection, which can be straight from the producer (A3).

Two qualities sit alongside these choices: "Producer gets adequate notice (48 hours)" and "Every producer can be reached". Showing the order in the producer's list makes notice better (A2) but hurts reachability, because the case says some producers use only email or phone. Emailing or phoning the order makes reachability better but hurts notice (A2). Neither option satisfies both qualities, so the group needs to decide this trade-off with evidence.

All four actors are expanded in the SR. The three new boundaries are drawn from the strategic BPMN pools (Customer, Local producers, Payment gateway (sandbox)) and the case study. T20 added no new dependency. The SD refinement is documented separately under T22 in section 5.

**Customer.** The root task is "Buy local food from one or more producers". It is AND-refined into the customer's own steps: Browse or search products, Add products to basket, Go to checkout, Amend basket (only if items are short), Review and confirm the purchase, Enter payment details, Receive order confirmation, and Receive or collect the food. Each Customer dependency now starts or ends at one of these steps. For example, "Go to checkout" depends on the Marketplace for "Stock availability confirmed", and "Enter payment details" is what the Marketplace's "Take card payment" depends on for "Payment details".

**Producer.** The root task is "Supply customer orders". It is AND-refined into Read the order, Prepare the products, Update stock levels, and the goal "Order handed over to the customer". That goal is OR-refined into two ways: Deliver to customer (A4) or Hand over at the farm (A3). "Prepare the products" is what depends on the Marketplace for the 48-hour notice, because the case says producers need at least 48 hours to prepare. "Update stock levels" is what the Marketplace's "Up-to-date stock levels" depends on.

**Payment gateway (sandbox).** The root task is "Handle payment requests (sandbox)". It is AND-refined into Check the payment, the goal "Payment approved or declined", and Look up the payment (on a status enquiry). The goal is OR-refined into Approve the payment or Decline the payment. "Check the payment" is what depends on the Marketplace for the "Payment request". The goal and "Look up the payment" are what the Marketplace relies on for "Payment decision made" and "Payment status".

No new qualities were added for these three actors, because the sources give no further trade-off for them. The Marketplace's two qualities and the Make and Hurt links are as before. The dependencies attach to the inner elements as listed in section 5.

## 7. Assumptions to validate

A1 is PayPal as an alternative payment means. The case only names the Stripe and PayPal sandboxes; the alternative itself comes from teacher feedback.

A2 is the Make and Hurt effects on the 48-hour notice quality. This is the group's judgement, not a case fact.

A3 is that the customer can collect straight from the producer. This comes from teacher feedback, and the case does not state it.

A4 is that the producer delivers the order to the customer. The strategic BPMN shows this, but the case does not say who delivers, so the group should confirm it.

## 8. Link to the BPMN and Camunda models

The full element-by-element check is in `docs/T14-Traceability-check.md`.

Payment taken and the gateway dependencies correspond to the payment steps in `camunda/payment/payment-order-processing.bpmn`.

Check stock and the amend step correspond to `camunda/checkout/checkout-stock-validation.bpmn`. The additional Stock issue information dependency represents the information provided to the customer when stock problems are identified.

Producers notified, Create and split order and the 5% commission correspond to the payment process.

The strategic model is `bpmn/BPMN sprint 2.bpmn`. PayPal (A1), the email or phone branch and the handover steps are in the i* and strategic models only, not in Camunda for Sprint 2.

The traceability documentation should be updated following the T22 SD refinement. Full alignment with the latest Sprint 3 BPMN remains to be verified.

## 9. Candidate requirements and questions

The models raise four questions for the group.

- How is the 48-hour notice enforced when a producer is reachable only by email or phone?
- Is PayPal in scope, or card only (A1)?
- What happens to a multi-vendor order if one producer cannot meet the notice period?
- Who confirms handover, the producer or the customer?

Note: AI was used in an assistive role in preparing this README.