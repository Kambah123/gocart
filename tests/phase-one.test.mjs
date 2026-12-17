import { test } from "node:test";
import assert from "node:assert/strict";
import { validStock, reserve, releaseExpired, CheckoutConflict } from "../lib/orders/inventory.mjs";

test("sellers supply nonnegative integer counts", () => {
    for (const value of [null, undefined, -1, 1.5, "3", 1000001]) assert.equal(validStock(value), false);
    for (const value of [0, 1, 1000000]) assert.equal(validStock(value), true);
});

test("two attempts at the last unit cannot both reserve it", async () => {
    let left = 1;
    const tx = { product: { async updateMany({where, data}) {
        assert.equal(where.inStock, true);
        assert.deepEqual(where.store, {isActive:true, status:"approved"});
        assert.equal(where.price, 500);
        if (left < where.stock.gte) return { count: 0 };
        left -= data.stock.decrement;
        return { count: 1 };
    } } };
    const buy = () => reserve(tx, [{id:"a", storeId:"s", price:500}], new Map([["a",1]]));
    const result = await Promise.allSettled([buy(),buy()]);
    assert.equal(result.filter(r => r.status === "fulfilled").length, 1);
    assert.ok(result.find(r => r.reason)?.reason instanceof CheckoutConflict);
    assert.equal(left,0);
});

test("products lock in stable order regardless of cart order", async () => {
    const ids = [];
    const tx = {product:{updateMany: async ({where}) => { ids.push(where.id); return {count:1}; }}};
    await reserve(tx,[{id:"b"},{id:"a"}],new Map([["a",1],["b",2]]));
    assert.deepEqual(ids,["a","b"]);
});

test("expiration restores each seller's stock once, even with overlapping sweeps", async () => {
    let released = false;
    const restored = [];
    const now = new Date();
    const db = {
        $transaction: fn => fn(db),
        order: {
            findMany: async () => [{paymentReference:"ref"},{paymentReference:"ref"}],
            updateManyAndReturn: async ({where, data}) => {
                assert.equal(where.isPaid, false);
                assert.equal(where.paymentMethod, "FLUTTERWAVE");
                assert.equal(where.releasedAt, null);
                assert.equal(where.reservedUntil.lte, now);
                assert.equal(data.reservedUntil, null);
                if (released) return [];
                released = true;
                return [{id:"1"},{id:"2"}];
            },
        },
        orderItem: {findMany:async ({where}) => {
            assert.deepEqual(where.orderId.in,["1","2"]);
            return [{productId:"b",quantity:3},{productId:"c",quantity:2}];
        }},
        product: { update:async ({where,data}) => restored.push([where.id,data.stock.increment]) },
    };
    await Promise.all([releaseExpired(db, now),releaseExpired(db, now)]);
    assert.deepEqual(restored,[["b",3],["c",2]]);
});
