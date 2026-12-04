import test from "node:test";
import assert from "node:assert/strict";
import {
    canTransition,
    nextStatus,
    statusProgress,
    statusLabel,
    isOrderStatus,
    paymentPatchForTransition,
} from "../lib/orders/status.js";

test("orders advance one step at a time", () => {
    assert.equal(nextStatus("ORDER_PLACED"), "PROCESSING");
    assert.equal(nextStatus("PROCESSING"), "SHIPPED");
    assert.equal(nextStatus("SHIPPED"), "DELIVERED");
    assert.equal(nextStatus("DELIVERED"), null);
});

test("only forward transitions are allowed", () => {
    assert.equal(canTransition("ORDER_PLACED", "PROCESSING"), true);
    assert.equal(canTransition("PROCESSING", "SHIPPED"), true);
    assert.equal(canTransition("SHIPPED", "DELIVERED"), true);

    assert.equal(canTransition("PROCESSING", "ORDER_PLACED"), false);
    assert.equal(canTransition("DELIVERED", "SHIPPED"), false);
    assert.equal(canTransition("ORDER_PLACED", "DELIVERED"), false);
    assert.equal(canTransition("DELIVERED", "DELIVERED"), false);
});

test("unknown states never transition", () => {
    assert.equal(canTransition("CANCELLED", "PROCESSING"), false);
    assert.equal(canTransition(undefined, "PROCESSING"), false);
    assert.equal(isOrderStatus("CANCELLED"), false);
    assert.equal(isOrderStatus("SHIPPED"), true);
});

test("progress reflects the fulfilment timeline", () => {
    assert.equal(statusProgress("ORDER_PLACED"), 0);
    assert.equal(statusProgress("DELIVERED"), 3);
    assert.equal(statusProgress("UNKNOWN"), -1);
});

test("status labels are human readable", () => {
    assert.equal(statusLabel("ORDER_PLACED"), "Order placed");
    assert.equal(statusLabel("DELIVERED"), "Delivered");
});

test("cash on delivery is marked paid only when delivered", () => {
    const cod = { paymentMethod: "COD", isPaid: false };
    assert.deepEqual(paymentPatchForTransition(cod, "SHIPPED"), {});
    assert.deepEqual(paymentPatchForTransition(cod, "DELIVERED"), { isPaid: true });

    // Already-paid orders and online payments are never touched.
    assert.deepEqual(paymentPatchForTransition({ paymentMethod: "COD", isPaid: true }, "DELIVERED"), {});
    assert.deepEqual(paymentPatchForTransition({ paymentMethod: "FLUTTERWAVE", isPaid: false }, "DELIVERED"), {});
});
