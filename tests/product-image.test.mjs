import test from "node:test";
import assert from "node:assert/strict";
import { getProductImage, getProductImages, PRODUCT_PLACEHOLDER_IMAGE } from "../lib/catalog/product-image.js";

test("missing product images fall back to the local placeholder", () => {
  assert.equal(getProductImage([]), PRODUCT_PLACEHOLDER_IMAGE);
  assert.equal(getProductImage(undefined), PRODUCT_PLACEHOLDER_IMAGE);
  assert.deepEqual(getProductImages([]), [PRODUCT_PLACEHOLDER_IMAGE]);
});

test("uploaded product images are still used when present", () => {
  assert.equal(getProductImage(["https://example.com/a.jpg"]), "https://example.com/a.jpg");
  assert.deepEqual(getProductImages(["https://example.com/a.jpg"]), ["https://example.com/a.jpg"]);
});
