import test from "node:test";
import assert from "node:assert/strict";
import { catalogLimit } from "../lib/catalog/limits.mjs";
import { awaitingPayment } from "../lib/orders/status.js";

test("homepage receives a full first page when limit is omitted", () => {
    assert.equal(catalogLimit(new URLSearchParams().get("limit")), 48);
    assert.equal(catalogLimit(""), 48);
    assert.equal(catalogLimit("60"), 60);
    assert.equal(catalogLimit("1000"), 100);
});

test("only COD can enter fulfilment before payment", () => {
    for (const paymentMethod of ["FLUTTERWAVE", "STRIPE"]) {
        assert.equal(awaitingPayment({ paymentMethod, isPaid: false }), true);
        assert.equal(awaitingPayment({ paymentMethod, isPaid: true }), false);
    }
    assert.equal(awaitingPayment({ paymentMethod: "COD", isPaid: false }), false);
});
