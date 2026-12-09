
// AI was used in an assistive role in writing this code.

const fs = require('fs');
const path = require('path');

const stockFile = path.join(
  __dirname,
  '..',
  'shared',
  'stock.json'
);

const inSeason = {
  "PRD-101": true,
  "PRD-102": true,
  "PRD-201": true,
  "PRD-202": true,
  "PRD-301": true
};

function checkStock(items) {
  const stock = JSON.parse(
    fs.readFileSync(stockFile, 'utf8')
  );

  const stockIssues = [];
  const groupedItems = new Map();

  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      stockIssues.push({
        productId: item.productId,
        productName: item.productName,
        requested: item.quantity,
        available: stock[item.productId] ?? 0,
        reason: "Invalid quantity"
      });
      continue;
    }

    if (groupedItems.has(item.productId)) {
      groupedItems.get(item.productId).quantity += item.quantity;
    } else {
      groupedItems.set(item.productId, { ...item });
    }
  }

  for (const item of groupedItems.values()) {
    const available = stock[item.productId] ?? 0;
    const isInSeason = inSeason[item.productId] === true;

    let reason = null;

    if (!isInSeason) {
      reason = "Product unavailable or out of season";
    } else if (available < item.quantity) {
      reason = "Insufficient stock";
    }

    if (reason) {
      stockIssues.push({
        productId: item.productId,
        productName: item.productName,
        requested: item.quantity,
        available,
        reason
      });
    }
  }

  // Preserve the order of products in the original basket.
  stockIssues.sort((a, b) =>
    items.findIndex(item => item.productId === a.productId) -
    items.findIndex(item => item.productId === b.productId)
  );

  const allInStock = stockIssues.length === 0;

  return {
    allInStock,
    stockAvailable: allInStock,
    stockIssues
  };
}

module.exports = { checkStock };
