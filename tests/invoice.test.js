var test = require('node:test');
var assert = require('node:assert/strict');
var pricing = require('../lib/pricing');
var invoice = require('../lib/invoice');
var reports = require('../lib/reports');
var db = require('../data/db.json');

// Fixed expected amounts keep these tests independent of either calculator.
function item(hsn, price, qty) {
  return { id: 1, sku: 'TEST', name: 'Test item', hsn: hsn, price: price, qty: qty || 1 };
}

var cases = [
  {
    name: 'mixed 5%, 12%, and 18% HSN slabs without a coupon',
    items: [item('1006', 100), item('0405', 100), item('0902', 100)],
    expected: [300, 0, 35, 335], rates: [5, 12, 18], taxes: [5, 12, 18]
  },
  {
    name: 'SAVE10 discounts the pre-tax subtotal before GST',
    items: [item('1006', 640), item('1512', 190, 2)], coupon: 'SAVE10',
    expected: [1020, 102, 45.9, 963.9], rates: [5, 5], taxes: [28.8, 17.1]
  },
  {
    name: 'SAVE10 respects its 150 rupee cap',
    items: [item('1508', 1120, 2)], coupon: 'SAVE10',
    expected: [2240, 150, 104.5, 2194.5], rates: [5], taxes: [104.5]
  },
  {
    name: 'FLAT50 is allocated proportionally across mixed slabs',
    items: [item('0405', 260), item('0902', 140)], coupon: 'FLAT50',
    expected: [400, 50, 49.35, 399.35], rates: [12, 18], taxes: [27.3, 22.05]
  },
  {
    name: 'a coupon below its minimum subtotal gives no discount',
    items: [item('1006', 400)], coupon: 'SAVE10',
    expected: [400, 0, 20, 420], rates: [5], taxes: [20]
  },
  {
    name: 'an inactive coupon gives no discount',
    items: [item('1006', 1000)], coupon: 'DIWALI20',
    expected: [1000, 0, 50, 1050], rates: [5], taxes: [50]
  },
  {
    name: 'an unknown coupon gives no discount',
    items: [item('0902', 100)], coupon: 'UNKNOWN',
    expected: [100, 0, 18, 118], rates: [18], taxes: [18]
  },
  {
    name: 'coupon codes are normalized',
    items: [item('1006', 100)], coupon: ' welcome ',
    expected: [100, 5, 4.75, 99.75], rates: [5], taxes: [4.75]
  },
  {
    name: 'missing and unknown HSN use the configured fallback',
    items: [item('', 100), item('UNKNOWN', 100)],
    expected: [200, 0, 36, 236], rates: [18, 18], taxes: [18, 18]
  },
  {
    name: 'explicit zero, decimal, and percentage GST rates override HSN',
    items: [
      Object.assign(item('0902', 100), { gstRate: 0 }),
      Object.assign(item('0902', 100), { gstRate: 0.05 }),
      Object.assign(item('0902', 100), { gstRate: 12 })
    ],
    expected: [300, 0, 17, 317], rates: [0, 5, 12], taxes: [0, 5, 12]
  },
  {
    name: 'GST is rounded per line before summing',
    items: [item('0902', 0.03), item('0902', 0.03), item('0902', 0.03)],
    expected: [0.09, 0, 0.03, 0.12], rates: [18, 18, 18], taxes: [0.01, 0.01, 0.01]
  },
  {
    name: 'an empty order has zero figures',
    items: [],
    expected: [0, 0, 0, 0], rates: [], taxes: []
  }
];

function amounts(figures) {
  return [figures.subtotal, figures.discount, figures.tax, figures.total];
}

cases.forEach(function (scenario) {
  test('checkout: ' + scenario.name, function () {
    var actual = pricing.computeTotals(scenario.items, scenario.coupon);
    assert.deepEqual(amounts(actual), scenario.expected);
    assert.deepEqual(actual.lines.map(function (line) { return line.gstPercent; }), scenario.rates);
    assert.deepEqual(actual.lines.map(function (line) { return line.tax; }), scenario.taxes);
  });

  test('invoice: ' + scenario.name, function () {
    var actual = invoice.computeInvoiceFigures(scenario);
    assert.deepEqual(amounts(actual), scenario.expected);
    assert.deepEqual(actual.rows.map(function (row) { return row.gstPercent; }), scenario.rates);
    assert.deepEqual(actual.rows.map(function (row) { return row.lineTax; }), scenario.taxes);
    assert.equal(Math.round((actual.cgst + actual.sgst) * 100), Math.round(actual.tax * 100));
  });
});

test('all stored orders agree with checkout and invoice calculations', function () {
  db.orders.forEach(function (order) {
    assert.deepEqual(amounts(pricing.computeTotals(order.items, order.coupon)), amounts(order), 'checkout #' + order.id);
    assert.deepEqual(amounts(invoice.computeInvoiceFigures(order)), amounts(order), 'invoice #' + order.id);
  });
});

test('GST reconciliation reports no mismatches for the stored orders', function () {
  var result = reports.getGstReconciliation(db);
  assert.equal(result.totalChecked, 8);
  assert.equal(result.mismatchCount, 0);
  assert.equal(result.totalDelta, 0);
  assert.ok(result.rows.every(function (row) { return row.matched; }));
});

test('printable invoice shows the capped discount, HSN GST and matching total', function () {
  var order = db.orders.find(function (o) { return o.id === 1004; });
  var figures = invoice.computeInvoiceFigures(order);
  assert.deepEqual(figures.rows[0], {
    name: order.items[0].name, sku: 'OIL-002', hsn: '1508',
    qty: 2, price: 1120, gstPercent: 5, line: 2240, lineTax: 104.5
  });
  var html = invoice.render(order);
  assert.ok(html.includes('<td class="r">5%</td>'));
  assert.ok(html.includes('₹104.50'));
  assert.ok(html.includes('-₹150.00'));
  assert.ok(html.includes('<td>Invoice Total</td><td class="r">₹2194.50</td>'));
  assert.ok(!html.includes('Accountant Reconciliation Notice:'));
});

test('genuine stored-total discrepancies still show the reconciliation warning', function () {
  var order = Object.assign({}, db.orders.find(function (o) { return o.id === 1008; }), { total: 589 });
  assert.ok(invoice.render(order).includes('Accountant Reconciliation Notice:'));
  assert.equal(reports.getGstReconciliation({ orders: [order] }).mismatchCount, 1);
});
