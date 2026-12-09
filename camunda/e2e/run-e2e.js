#!/usr/bin/env node
// PW9 (SCRUM-25) – automated end-to-end test of the linked checkout → payment flow.
// Starts real process instances on the local Camunda 8 Run, completes every user task
// through the Orchestration Cluster REST API (the same thing Tasklist does), and checks
// which end event each process reached, the key variables and camunda/shared/stock.json.
// Covers every alternative and exception path in Use Case 2. Results are written to
// camunda/evidence/pw9/. AI-assisted code; reviewed and understood by Mackenzie.
//
// Before running: start Camunda 8 Run and the 4 workers (see camunda/e2e/README.md).
// Run:            node camunda/e2e/run-e2e.js            (all scenarios)
//                 node camunda/e2e/run-e2e.js T1 T5      (only some)
//                 node camunda/e2e/run-e2e.js --no-deploy

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const BASE = (process.env.CAMUNDA_REST_ADDRESS || 'http://localhost:8080/v2').replace(/\/$/, '');
const ROOT = path.resolve(__dirname, '..', '..');
const file = (...p) => path.join(ROOT, ...p);
const STOCK_FILE = file('camunda', 'shared', 'stock.json');
const STOCK_HIDDEN = `${STOCK_FILE}.pw9-hidden`;
const PRODUCTS = JSON.parse(fs.readFileSync(file('camunda', 'shared', 'products.json'), 'utf8'));
const paymentLogic = require(file('camunda', 'payment', 'workers', 'logic.js'));

const CHECKOUT_BPMN = file('camunda', 'checkout', 'checkout-stock-validation.bpmn');
const PAYMENT_BPMN = file('camunda', 'payment', 'payment-order-processing.bpmn');
const RESOURCES = [
  CHECKOUT_BPMN,
  file('camunda', 'checkout', 'browse-products.form'),
  file('camunda', 'checkout', 'amend-basket.form'),
  file('camunda', 'checkout', 'review-order.form'),
  PAYMENT_BPMN,
  file('camunda', 'payment', 'enter-payment-details.form'),
  file('camunda', 'payment', 'payment-declined.form'),
];

// ---------- read element ids from the BPMN files, by name, so the test follows the models ----------
function readBpmn(bpmnFile) {
  const xml = fs.readFileSync(bpmnFile, 'utf8');
  const decode = (s) => s.replace(/&amp;|&#38;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&#10;/g, ' ');
  const byName = {};
  for (const m of xml.matchAll(/<bpmn:(\w+)\s([^>]*)>/g)) {
    const id = /\bid="([^"]+)"/.exec(m[2]);
    const name = /\bname="([^"]*)"/.exec(m[2]);
    if (id && name) byName[decode(name[1]).trim()] = id[1];
  }
  const processId = /<bpmn:process\s[^>]*\bid="([^"]+)"/.exec(xml)[1];
  return { byName, processId };
}
const checkout = readBpmn(CHECKOUT_BPMN);
const payment = readBpmn(PAYMENT_BPMN);
function el(model, name) {
  const id = model.byName[name];
  if (!id) throw new Error(`No element named "${name}" in the BPMN – has it been renamed?`);
  return id;
}
const CO = {
  browse: el(checkout, 'Browse or search products'),
  amend: el(checkout, 'Amend basket'),
  review: el(checkout, 'Review and confirm order'),
  finished: el(checkout, 'Checkout and payment finished'),
  cancelled: el(checkout, 'Checkout cancelled'),
  failed: el(checkout, 'Checkout failed'),
};
const PAY = {
  createOrder: 'Task_CreateOrder',
  enterDetails: 'Task_EnterPaymentDetails',
  retryOrCancel: 'Task_RetryOrCancel',
  serviceError: 'Boundary_PaymentServiceError',
  flagAdmin: 'Task_FlagForAdmin',
  tellPending: 'Task_NotifyCustomerFailure',
  producersNotified: 'End_ProducersNotified',
  orderCancelled: 'End_OrderCancelled',
  orderHeld: 'End_PaymentFailedFlagged',
};

// ---------- REST helpers ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(method, p, body) {
  let res;
  try {
    res = await fetch(BASE + p, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    throw new Error(`Cannot reach Camunda at ${BASE} – is Camunda 8 Run started? (${err.cause?.code || err.message})`);
  }
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${p} → HTTP ${res.status}: ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : {};
}
const search = async (resource, filter) =>
  (await api('POST', `/${resource}/search`, { filter, page: { limit: 100 } })).items || [];

async function activeElements(processInstanceKey) {
  try {
    const items = await search('element-instances', { processInstanceKey, state: 'ACTIVE' });
    return items.map((i) => i.elementName || i.elementId).join(', ') || 'none';
  } catch {
    return 'unknown';
  }
}

async function activeIncidents(keys) {
  const found = [];
  for (const k of keys) {
    try {
      const items = await search('incidents', { processInstanceKey: k });
      for (const i of items) if (i.state === 'ACTIVE') found.push(`${i.elementId}: ${i.errorMessage}`);
    } catch { /* incident search not essential */ }
  }
  return found;
}

// Polls until fn() returns something truthy. Search results in Camunda are eventually
// consistent, so a short wait between steps is normal.
async function waitFor(desc, fn, { timeoutMs = 60000, watch = [] } = {}) {
  const end = Date.now() + timeoutMs;
  let tick = 0;
  while (Date.now() < end) {
    const v = await fn();
    if (v) return v;
    if (watch.length && ++tick % 5 === 0) {
      const inc = await activeIncidents(watch);
      if (inc.length) throw new Error(`Incident while waiting for ${desc}: ${inc.join(' | ')}`);
    }
    await sleep(1000);
  }
  const where = watch.length ? ` Still active: ${await activeElements(watch[watch.length - 1])}.` : '';
  throw new Error(`Timed out after ${timeoutMs / 1000}s waiting for ${desc}.${where} Is the worker for that step running?`);
}

async function startCheckout(basketId) {
  const r = await api('POST', '/process-instances', {
    processDefinitionId: checkout.processId,
    variables: { basketId, customerId: 'CUST-207' },
  });
  return String(r.processInstanceKey);
}

async function completeTask(processInstanceKey, elementId, variables, label, watch) {
  const task = await waitFor(`user task "${label}"`, async () => {
    const items = await search('user-tasks', { processInstanceKey, elementId, state: 'CREATED' });
    return items[0];
  }, { watch });
  const key = String(task.userTaskKey);
  try { await api('POST', `/user-tasks/${key}/assignment`, { assignee: 'demo' }); } catch { /* optional on c8run */ }
  await api('POST', `/user-tasks/${key}/completion`, { variables });
  await waitFor(`"${label}" to be completed`, async () => {
    const t = await api('GET', `/user-tasks/${key}`);
    return t.state && t.state !== 'CREATED';
  });
}

async function waitForTask(processInstanceKey, elementId, label, watch) {
  return waitFor(`user task "${label}"`, async () =>
    (await search('user-tasks', { processInstanceKey, elementId, state: 'CREATED' }))[0], { watch });
}

async function childOf(rootKey, watch) {
  const child = await waitFor('the payment process (call activity) to start', async () =>
    (await search('process-instances', { parentProcessInstanceKey: rootKey }))[0], { watch });
  return String(child.processInstanceKey);
}

async function children(rootKey) {
  return search('process-instances', { parentProcessInstanceKey: rootKey });
}

async function waitDone(key, watch, timeoutMs = 60000) {
  return waitFor('the process instance to finish', async () => {
    const pi = await api('GET', `/process-instances/${key}`);
    return pi.state && pi.state !== 'ACTIVE' ? pi.state : null;
  }, { watch, timeoutMs });
}

// Number of completed instances of an element. Waits a little, because search is eventually consistent.
async function countReached(processInstanceKey, elementId, expectAtLeast = 1) {
  let n = 0;
  for (let i = 0; i < 10; i++) {
    const items = await search('element-instances', { processInstanceKey, elementId });
    n = items.filter((x) => x.state === 'COMPLETED').length;
    if (n >= expectAtLeast) return n;
    await sleep(1000);
  }
  return n;
}

async function vars(processInstanceKey) {
  const out = {};
  for (let i = 0; i < 5; i++) {
    const items = await search('variables', { processInstanceKey, scopeKey: processInstanceKey });
    for (const v of items) {
      let value = v.value;
      if (v.isTruncated) value = (await api('GET', `/variables/${v.variableKey}`)).value;
      try { out[v.name] = JSON.parse(value); } catch { out[v.name] = value; }
    }
    if (Object.keys(out).length) return out;
    await sleep(1000);
  }
  return out;
}

async function cancelIfActive(key) {
  try {
    const pi = await api('GET', `/process-instances/${key}`);
    if (pi.state === 'ACTIVE') await api('POST', `/process-instances/${key}/cancellation`, {});
  } catch { /* best effort */ }
}

// ---------- stock and expected values ----------
const readStock = () => JSON.parse(fs.readFileSync(STOCK_FILE, 'utf8'));
const ORIGINAL_STOCK = fs.readFileSync(STOCK_FILE, 'utf8');
function restoreStock() {
  if (fs.existsSync(STOCK_HIDDEN)) fs.renameSync(STOCK_HIDDEN, STOCK_FILE);
  fs.writeFileSync(STOCK_FILE, ORIGINAL_STOCK);
}
process.on('SIGINT', () => { restoreStock(); console.log('\nStopped – stock.json restored.'); process.exit(130); });

function expectedFor(basket) {
  const byProducer = {};
  for (const { productId, quantity } of basket) {
    const p = PRODUCTS[productId];
    byProducer[p.producerId] = (byProducer[p.producerId] || 0) + Math.round(p.unitPrice * 100) * quantity;
  }
  const producerOrders = Object.entries(byProducer).map(([producerId, pence]) => ({ producerId, subtotal: pence / 100 }));
  const orderTotal = Object.values(byProducer).reduce((a, b) => a + b, 0) / 100;
  const { marketplaceCommission } = paymentLogic.calculateCommission(producerOrders, orderTotal);
  return { orderTotal, marketplaceCommission, producers: producerOrders.length };
}
const stockAfter = (before, basket) => {
  const s = { ...before };
  for (const { productId, quantity } of basket) s[productId] -= quantity;
  return s;
};
const sameStock = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const stockText = (s, ids) => ids.map((id) => `${id} ${s[id]}`).join(', ');

const BASKET = [
  { productId: 'PRD-101', quantity: 1 },
  { productId: 'PRD-201', quantity: 2 },
  { productId: 'PRD-301', quantity: 1 },
];
const BASKET_IDS = BASKET.map((b) => b.productId);
const VISA = { paymentMethod: 'VISA', paymentToken: 'tok_visa_test' };
const DECLINED = { paymentMethod: 'VISA', paymentToken: 'tok_declined' };
const UNAVAILABLE = { paymentMethod: 'VISA', paymentToken: 'tok_unavailable' };

// ---------- scenarios ----------
// Each scenario returns { keys, checks: [[description, ok, detail]] }.
const RUN_ID = new Date().toISOString().slice(5, 16).replace(/[-:T]/g, '');

async function checkoutToPayment(id, basket) {
  const root = await startCheckout(`BASKET-PW9-${RUN_ID}-${id}`);
  const keys = { checkout: root };
  await completeTask(root, CO.browse, { items: basket }, 'Browse or search products', [root]);
  await completeTask(root, CO.review, { orderConfirmed: true }, 'Review and confirm order', [root]);
  keys.payment = await childOf(root, [root]);
  return keys;
}

const SCENARIOS = {
  async T1() {
    const before = readStock();
    const exp = expectedFor(BASKET);
    const keys = await checkoutToPayment('T1', BASKET);
    const w = [keys.checkout, keys.payment];
    await completeTask(keys.payment, PAY.enterDetails, VISA, 'Enter payment details', w);
    await waitDone(keys.checkout, w);
    const v = await vars(keys.payment);
    const after = readStock();
    return { keys, checks: [
      ['Payment ends at "Producers notified"', await countReached(keys.payment, PAY.producersNotified) === 1],
      ['Checkout ends at "Checkout and payment finished"', await countReached(keys.checkout, CO.finished) === 1],
      [`orderTotal = ${exp.orderTotal}`, v.orderTotal === exp.orderTotal, `got ${v.orderTotal}`],
      [`marketplaceCommission = ${exp.marketplaceCommission} (5%)`, v.marketplaceCommission === exp.marketplaceCommission, `got ${v.marketplaceCommission}`],
      [`${exp.producers} producer orders`, Array.isArray(v.producerOrders) && v.producerOrders.length === exp.producers, `got ${v.producerOrders?.length}`],
      ['paymentStatus = SUCCESS', v.paymentStatus === 'SUCCESS', `got ${v.paymentStatus}`],
      ['Stock reduced by the basket in shared/stock.json', sameStock(after, stockAfter(before, BASKET)), `${stockText(before, BASKET_IDS)} → ${stockText(after, BASKET_IDS)}`],
    ] };
  },

  async T2() {
    const before = readStock();
    const want = before['PRD-301'] + 1;
    const root = await startCheckout(`BASKET-PW9-${RUN_ID}-T2`);
    const keys = { checkout: root };
    await completeTask(root, CO.browse, { items: [{ productId: 'PRD-301', quantity: want }] }, 'Browse or search products', [root]);
    await waitForTask(root, CO.amend, 'Amend basket', [root]);
    const v = await vars(root);
    await completeTask(root, CO.amend, { items: [{ productId: 'PRD-301', quantity: want }], continueCheckout: false }, 'Amend basket', [root]);
    await waitDone(root, [root]);
    return { keys, checks: [
      [`Asking for ${want} × PRD-301 (only ${before['PRD-301']} left after the last payment) fails the stock check`, v.allInStock === false, `allInStock = ${v.allInStock}`],
      ['Customer is sent to "Amend basket"', true],
      ['Checkout ends at "Checkout cancelled"', await countReached(root, CO.cancelled) === 1],
      ['Payment is never started', (await children(root)).length === 0],
      ['Stock unchanged', sameStock(readStock(), before)],
    ] };
  },

  async T3() {
    const before = readStock();
    const tooMany = before['PRD-301'] + 5;
    const amended = [{ productId: 'PRD-301', quantity: 2 }];
    const root = await startCheckout(`BASKET-PW9-${RUN_ID}-T3`);
    const keys = { checkout: root };
    await completeTask(root, CO.browse, { items: [{ productId: 'PRD-301', quantity: tooMany }] }, 'Browse or search products', [root]);
    await completeTask(root, CO.amend, { items: amended, continueCheckout: true }, 'Amend basket', [root]);
    await completeTask(root, CO.review, { orderConfirmed: true }, 'Review and confirm order', [root]);
    keys.payment = await childOf(root, [root]);
    const w = [root, keys.payment];
    await completeTask(keys.payment, PAY.enterDetails, VISA, 'Enter payment details', w);
    await waitDone(root, w);
    return { keys, checks: [
      ['Stock check runs again after the amend', await countReached(root, el(checkout, 'Check stock for each item'), 2) >= 2],
      ['Payment ends at "Producers notified"', await countReached(keys.payment, PAY.producersNotified) === 1],
      ['Only the amended quantity (2) is taken from stock', sameStock(readStock(), stockAfter(before, amended)), `PRD-301 ${before['PRD-301']} → ${readStock()['PRD-301']}`],
    ] };
  },

  async T4() {
    const before = readStock();
    const root = await startCheckout(`BASKET-PW9-${RUN_ID}-T4`);
    const keys = { checkout: root };
    const basket = [{ productId: 'PRD-301', quantity: before['PRD-301'] + 5 }];
    await completeTask(root, CO.browse, { items: basket }, 'Browse or search products', [root]);
    await completeTask(root, CO.amend, { items: basket, continueCheckout: false }, 'Amend basket', [root]);
    await waitDone(root, [root]);
    return { keys, checks: [
      ['Checkout ends at "Checkout cancelled"', await countReached(root, CO.cancelled) === 1],
      ['Payment is never started', (await children(root)).length === 0],
      ['Stock unchanged', sameStock(readStock(), before)],
    ] };
  },

  async T5() {
    const before = readStock();
    const keys = await checkoutToPayment('T5', BASKET);
    const w = [keys.checkout, keys.payment];
    await completeTask(keys.payment, PAY.enterDetails, DECLINED, 'Enter payment details (tok_declined)', w);
    await waitForTask(keys.payment, PAY.retryOrCancel, 'Payment declined – retry or cancel?', w);
    const declined = await vars(keys.payment);
    const stockAtDecline = readStock();
    await completeTask(keys.payment, PAY.retryOrCancel, { retryChoice: 'retry' }, 'Payment declined – retry or cancel?', w);
    await completeTask(keys.payment, PAY.enterDetails, VISA, 'Enter payment details (retry)', w);
    await waitDone(keys.checkout, w);
    const v = await vars(keys.payment);
    return { keys, checks: [
      ['Declined payment reaches the "retry or cancel" form', true],
      ['paymentStatus = DECLINED with a reason for the form', declined.paymentStatus === 'DECLINED' && !!declined.declineReason, `${declined.paymentStatus}, ${declined.declineReason}`],
      ['Stock NOT reduced after the decline', sameStock(stockAtDecline, before)],
      ['Order details kept: same orderId after retry', !!declined.orderId && v.orderId === declined.orderId, `${declined.orderId} → ${v.orderId}`],
      ['Order created only once', await countReached(keys.payment, PAY.createOrder) === 1],
      ['After retry, payment ends at "Producers notified"', await countReached(keys.payment, PAY.producersNotified) === 1],
      ['Stock reduced exactly once', sameStock(readStock(), stockAfter(before, BASKET)), `${stockText(before, BASKET_IDS)} → ${stockText(readStock(), BASKET_IDS)}`],
    ] };
  },

  async T6() {
    const before = readStock();
    const keys = await checkoutToPayment('T6', BASKET);
    const w = [keys.checkout, keys.payment];
    await completeTask(keys.payment, PAY.enterDetails, DECLINED, 'Enter payment details (tok_declined)', w);
    await completeTask(keys.payment, PAY.retryOrCancel, { retryChoice: 'cancel' }, 'Payment declined – retry or cancel?', w);
    await waitDone(keys.checkout, w);
    return { keys, checks: [
      ['Payment ends at "Order cancelled"', await countReached(keys.payment, PAY.orderCancelled) === 1],
      ['No producer notified', await countReached(keys.payment, PAY.producersNotified, 0) === 0],
      ['Stock unchanged', sameStock(readStock(), before)],
    ] };
  },

  async T7() {
    const before = readStock();
    const keys = await checkoutToPayment('T7', BASKET);
    const w = [keys.checkout, keys.payment];
    await completeTask(keys.payment, PAY.enterDetails, UNAVAILABLE, 'Enter payment details (tok_unavailable)', w);
    console.log('      waiting for 3 tries, 10 s apart…');
    await waitDone(keys.checkout, w, 180000);
    const v = await vars(keys.payment);
    return { keys, checks: [
      ['"Service unavailable" error caught 3 times (3 tries)', await countReached(keys.payment, PAY.serviceError, 3) === 3],
      ['retryCount = 3', v.retryCount === 3, `got ${v.retryCount}`],
      ['Administrator flagged to check payment status', await countReached(keys.payment, PAY.flagAdmin) === 1],
      ['Customer told payment is pending', await countReached(keys.payment, PAY.tellPending) === 1],
      ['Payment ends at "Order held until payment is confirmed" (not terminated)', await countReached(keys.payment, PAY.orderHeld) === 1],
      ['orderStatus = PAYMENT_PENDING', v.orderStatus === 'PAYMENT_PENDING', `got ${v.orderStatus}`],
      ['Stock unchanged', sameStock(readStock(), before)],
    ] };
  },

  async T9() {
    const before = readStock();
    const root = await startCheckout(`BASKET-PW9-${RUN_ID}-T9`);
    const keys = { checkout: root };
    await waitForTask(root, CO.browse, 'Browse or search products', [root]);
    fs.renameSync(STOCK_FILE, STOCK_HIDDEN); // the stock service can no longer read its data
    try {
      await completeTask(root, CO.browse, { items: [{ productId: 'PRD-101', quantity: 1 }] }, 'Browse or search products', [root]);
      await waitDone(root, [root]);
    } finally {
      fs.renameSync(STOCK_HIDDEN, STOCK_FILE);
    }
    return { keys, checks: [
      ['"Stock service unavailable" error leads to "Checkout failed"', await countReached(root, CO.failed) === 1],
      ['Payment is never started', (await children(root)).length === 0],
      ['Stock file restored and unchanged', sameStock(readStock(), before)],
    ] };
  },
};

const TITLES = {
  T1: 'Happy path: browse → stock check → review → pay → producers notified',
  T2: 'Stock reduced by payment is seen by the next checkout (T19)',
  T3: 'Insufficient stock → amend → stock re-check → pay (US3)',
  T4: 'Insufficient stock → cancel',
  T5: 'Payment declined → retry → success (US7)',
  T6: 'Payment declined → cancel (US7)',
  T7: 'Payment service unavailable → 3 tries → order held, payment pending (US8)',
  T9: 'Stock service unavailable → checkout failed (T26)',
};

// ---------- main ----------
async function main() {
  const args = process.argv.slice(2);
  const only = args.filter((a) => /^T\d+$/i.test(a)).map((a) => a.toUpperCase());
  const ids = Object.keys(SCENARIOS).filter((id) => !only.length || only.includes(id));

  const topo = await api('GET', '/topology');
  console.log(`Camunda ${topo.gatewayVersion || ''} at ${BASE}`);

  if (!args.includes('--no-deploy')) {
    const form = new FormData();
    for (const f of RESOURCES) form.append('resources', new Blob([fs.readFileSync(f)]), path.basename(f));
    const res = await fetch(`${BASE}/deployments`, { method: 'POST', body: form });
    if (!res.ok) throw new Error(`Deployment failed: HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
    console.log(`Deployed ${RESOURCES.length} files (2 BPMN, 5 forms)`);
    await sleep(2000);
  }

  const results = [];
  for (const id of ids) {
    console.log(`\n${id}  ${TITLES[id]}`);
    const started = Date.now();
    let r;
    try {
      r = await SCENARIOS[id]();
    } catch (err) {
      r = { keys: {}, checks: [['Scenario ran to the end', false, err.message]] };
    }
    for (const k of Object.values(r.keys)) await cancelIfActive(k);
    const passed = r.checks.every(([, ok]) => ok);
    for (const [desc, ok, detail] of r.checks) console.log(`   ${ok ? '✔' : '✘'} ${desc}${detail ? `  (${detail})` : ''}`);
    console.log(`   ${passed ? 'PASS' : 'FAIL'}  ${Object.entries(r.keys).map(([n, k]) => `${n} instance ${k}`).join(', ')}`);
    results.push({ id, title: TITLES[id], passed, seconds: Math.round((Date.now() - started) / 1000), ...r });
  }
  return results;
}

function writeReport(results) {
  const dir = file('camunda', 'evidence', 'pw9');
  fs.mkdirSync(dir, { recursive: true });
  let commit = 'unknown';
  try { commit = execSync('git rev-parse --short HEAD', { cwd: ROOT }).toString().trim(); } catch { /* not a git checkout */ }
  const passed = results.filter((r) => r.passed).length;
  const lines = [
    '# PW9 – automated end-to-end test results',
    '',
    `Run: ${new Date().toLocaleString('en-GB')} · commit \`${commit}\` · Camunda REST API ${BASE}`,
    '',
    `**${passed} of ${results.length} scenarios passed.** Produced by \`node camunda/e2e/run-e2e.js\`. The instance numbers can be opened in Operate.`,
    '',
    '| ID | Scenario | Result | Process instances |',
    '|---|---|---|---|',
    ...results.map((r) => `| ${r.id} | ${r.title} | ${r.passed ? '✅ Pass' : '❌ Fail'} | ${Object.entries(r.keys).map(([n, k]) => `${n} \`${k}\``).join(', ')} |`),
    '',
    '## Checks',
    '',
    ...results.flatMap((r) => [
      `### ${r.id} – ${r.title}`,
      '',
      ...r.checks.map(([d, ok, detail]) => `- ${ok ? '✔' : '✘'} ${d}${detail ? ` (${detail})` : ''}`),
      '',
    ]),
    'T8 (payment service not responding, 30-second timer) is run by hand: see `docs/PW9-end-to-end-testing.md`. T10 (30-minute timers) is covered by `camunda/evidence/checkout-sprint3/`.',
    '',
    '`camunda/shared/stock.json` is put back to its starting values when the test finishes.',
    '',
  ];
  fs.writeFileSync(path.join(dir, 'pw9-results.md'), lines.join('\n'));
  fs.writeFileSync(path.join(dir, 'pw9-results.json'), JSON.stringify({ commit, base: BASE, results }, null, 2));
  console.log(`\n${passed}/${results.length} passed. Report: camunda/evidence/pw9/pw9-results.md`);
}

main()
  .then((results) => {
    restoreStock();
    console.log('stock.json restored to its starting values.');
    writeReport(results);
    process.exit(results.every((r) => r.passed) ? 0 : 1);
  })
  .catch((err) => {
    restoreStock();
    console.error(`\n✘ ${err.message}`);
    process.exit(2);
  });
