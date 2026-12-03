import test from "node:test";
import assert from "node:assert/strict";
import { getDeliveryFee, allocateCheckoutDeliveryFee } from "../lib/delivery/pricing.mjs";

test("Birnin Kebbi deliveries in Kebbi cost NGN 1,000", () => {
  assert.equal(getDeliveryFee("Birnin Kebbi", "Kebbi"), 1000);
});

test("destinations outside Birnin Kebbi cost NGN 2,000", () => {
  assert.equal(getDeliveryFee("Argungu", "Kebbi"), 2000);
  assert.equal(getDeliveryFee("Suleja", "Niger"), 2000);
});

test("delivery is charged only once across multiple seller orders", () => {
  const allocation = allocateCheckoutDeliveryFee(["store-c", "store-a", "store-b"], 2000);
  assert.deepEqual(allocation, [
    { storeId: "store-a", deliveryFee: 2000 },
    { storeId: "store-b", deliveryFee: 0 },
    { storeId: "store-c", deliveryFee: 0 },
  ]);
  assert.equal(allocation.reduce((sum, item) => sum + item.deliveryFee, 0), 2000);
});

test("a single seller receives the full delivery fee", () => {
  assert.deepEqual(allocateCheckoutDeliveryFee(["store-a"], 1000), [
    { storeId: "store-a", deliveryFee: 1000 },
  ]);
});
