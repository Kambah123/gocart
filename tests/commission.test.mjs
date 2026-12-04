import test from "node:test";
import assert from "node:assert/strict";

import {
  DEFAULT_COMMISSION_RATE_PERCENT,
  commissionForOrder,
  getCommissionRatePercent,
  parseCommissionRatePercent,
  productRevenue,
  summarizeCommission,
  vendorNetForOrder,
} from "../lib/monetization/commission.mjs";

test("commission rate falls back safely for bad values", () => {
  assert.equal(parseCommissionRatePercent("10"), 10);
  assert.equal(parseCommissionRatePercent("0"), 0);
  assert.equal(parseCommissionRatePercent("100"), 100);
  assert.equal(parseCommissionRatePercent("abc"), DEFAULT_COMMISSION_RATE_PERCENT);
  assert.equal(parseCommissionRatePercent("-5"), DEFAULT_COMMISSION_RATE_PERCENT);
  assert.equal(parseCommissionRatePercent("150"), DEFAULT_COMMISSION_RATE_PERCENT);
  assert.equal(getCommissionRatePercent({ COMMISSION_RATE_PERCENT: "12.5" }), 12.5);
});

test("product revenue excludes delivery fees", () => {
  assert.equal(productRevenue({ total: 5500, deliveryFee: 500 }), 5000);
  assert.equal(productRevenue({ total: 500, deliveryFee: 900 }), 0);
});

test("commission and vendor net split paid product revenue", () => {
  const order = { total: 5500, deliveryFee: 500, isPaid: true };
  assert.equal(commissionForOrder(order, 10), 500);
  assert.equal(vendorNetForOrder(order, 10), 4500);
});

test("unpaid orders generate no commission or vendor earnings", () => {
  const order = { total: 5500, deliveryFee: 500, isPaid: false };
  assert.equal(commissionForOrder(order, 10), 0);
  assert.equal(vendorNetForOrder(order, 10), 0);
});

test("commission summary separates commission, vendor net, and delivery fees", () => {
  const orders = [
    { total: 5500, deliveryFee: 500, isPaid: true },
    { total: 2100, deliveryFee: 0, isPaid: true },
    { total: 3200, deliveryFee: 1000, isPaid: false },
  ];

  const summary = summarizeCommission(orders, 10);
  assert.equal(summary.paidOrders, 2);
  assert.equal(summary.unpaidOrders, 1);
  assert.equal(summary.grossProductRevenue, 7100);
  assert.equal(summary.commission, 710);
  assert.equal(summary.vendorNet, 6390);
  assert.equal(summary.deliveryFees, 500);
  assert.equal(summary.unpaidValue, 3200);
});
