# Checkout & Stock Validation – Camunda files

Owner: Yunus · Jira: SCRUM-19 (PW3), SCRUM-39 (PW6a), SCRUM-9 (US5), SCRUM-5 (US1), SCRUM-10 (US11), SCRUM-7 (US3), SCRUM-51 (PW6d), SCRUM-52 (T26), SCRUM-8 (US4)

| File | What it is |
|---|---|
| `checkout-stock-validation.bpmn` | The operational checkout BPMN (PW3) |
| `browse-products.form` | Camunda Form for **Browse or search products** (form ID `browse-products`, US11) |
| `amend-basket.form` | Camunda Form for **Amend basket** (form ID `amend-basket`, PW6d / US3) |
| `review-order.form` | Camunda Form for **Review and confirm order** (form ID `review-order`, US5) |
| `test-data/sample-basket.json` | A multi-vendor basket (3 producers, 5 items) used to start the checkout process |
| `test-data/review-order-variables.json` | The same basket as it looks at the review step, after producers and delivery have been worked out |
| `workers/` | Job workers for the checkout service tasks (see **Workers** below) |
| `../shared/products.json` | The product catalogue: name, type of food, producer and price of each product |
| `../shared/producers.json` | Each producer's name and delivery or collection option |
| `../shared/stock.json` | Stock left for each product (shared with the stock service and payment) |

## Process data
These names follow the hand-off proposed on SCRUM-19, so checkout connects to Payment & Order Processing.

**Checkout starts with (US1):**

| Variable | Contents |
|---|---|
| `basketId` | Basket reference, e.g. `BASKET-1042` |
| `customerId` | Customer reference |
| `items` | Optional. A basket to start from, e.g. `test-data/sample-basket.json`. Without it the customer starts with an empty basket |

**Set while the customer shops and amends the basket:**

| Variable | Set by | Contents |
|---|---|---|
| `products` | `list-products` | Every product with `productId`, `productName`, `category`, `producerName`, `price` (e.g. `£4.20`) and `available` (stock left) |
| `items` | browse and amend forms | The basket as `{productId, quantity}`. `identify-producers` fills in `productName`, `producerId`, `producerName` and `unitPrice` from the catalogue |
| `searchTerm` | browse form | What the customer searched for |
| `allInStock`, `stockIssues` | `check-stock` (stock service) | Whether everything can be supplied, and what can't |
| `stockMessages` | `notify-stock-issue` | One message per problem, shown on the amend form, e.g. "Mature cheddar 400g: only 15 left, you asked for 16" |
| `continueCheckout` | amend form | `true` to check stock again, `false` to cancel. The "Continue with order?" gateway uses `=continueCheckout = true` |

**Added before the review step (by the producer and delivery service tasks):**

| Variable | Contents |
|---|---|
| `items` | The full basket: `{productId, productName, producerId, producerName, quantity, unitPrice}` |
| `producerOrders` | One entry per producer: `{producerId, producerName, items, subtotal, deliveryMethod}` |
| `orderTotal` | Sum of the producer subtotals, in pounds |

**Set by the review-order form (US5):**

| Variable | Contents |
|---|---|
| `orderConfirmed` | `true` if the customer ticks the confirmation box, otherwise `false`. The "Order confirmed?" gateway uses `=orderConfirmed = true` |

Prices are stored in pounds (e.g. `4.2`) and the forms show them as `£4.20`.

## The forms
Each user task links its form in the BPMN (**Details** → **Form** → **Linked Camunda Form**). Deploy the forms together with the BPMN.

| User task | Form ID | What the customer can do |
|---|---|---|
| Browse or search products | `browse-products` | Search by product, producer or type of food (the product table filters as they type), then fill the basket: choose a product and quantity, add or remove lines |
| Amend basket | `amend-basket` | See what can't be supplied and why, change quantities, swap or remove products, add others, then check stock again or untick the box to cancel |
| Review and confirm order | `review-order` | See the basket, the order grouped by producer with delivery or collection, and the total, then confirm or go back to amend the basket |

Quantities must be whole numbers of 1 or more; to drop a product the customer removes its line. The same product chosen twice becomes one line with the quantities added together.

## Workers
`workers/` is a Node.js app that completes the checkout service tasks in Camunda. `check-stock` is handled by the stock service (US2), not here. The shared files are read on every job, so stock reduced by payment shows up straight away.

| Job type | Service task | Reads | Sets |
|---|---|---|---|
| `list-products` | Show products | `../shared/products.json`, `producers.json`, `stock.json` | `products` |
| `identify-producers` | Identify producers involved | `items`, `../shared/products.json`, `producers.json` | `items` (full details), `producerOrders` (one entry per producer with its items and `subtotal`) |
| `determine-delivery` | Determine delivery or collection arrangements | `producerOrders`, `../shared/producers.json` | `producerOrders` (adds `deliveryMethod`), `orderTotal` |
| `notify-stock-issue` | Inform customer of stock issue | `stockIssues`, `../shared/products.json` | `stockMessages` |
| `notify-checkout-failed` | Ask customer to try later | – | – (shows "Sorry, we can't check stock right now…") |

Money is calculated in whole pence, so totals are exact. A producer missing from `producers.json` gets "Collection from producer". If the basket is empty or has a product that isn't in the catalogue, the job fails with an incident in Operate instead of retrying.

**Run it** (Camunda 8 Run must be running – see the main README):
```bash
cd camunda/checkout/workers
npm install
node worker.js
```
**Test it:** `npm test`. The tests check that a basket sent by the forms is filled in from the catalogue exactly like the sample basket, that the sample basket gives exactly the data in `test-data/review-order-variables.json`, that each producer only gets their own items, that totals are exact to the penny, the delivery fallback, and that every problem the real stock service returns becomes a clear message.

*AI was used in an assistive role to create the forms, test data and workers. They were reviewed and tested by our team.*
