export const PRODUCT_PLACEHOLDER_IMAGE = "/placeholder-product.svg";

export function getProductImage(images) {
  if (Array.isArray(images)) {
    const first = images.find(image => typeof image === "string" && image.trim());
    if (first) return first;
  }
  return PRODUCT_PLACEHOLDER_IMAGE;
}

export function getProductImages(images) {
  const list = Array.isArray(images)
    ? images.filter(image => typeof image === "string" && image.trim())
    : [];
  return list.length ? list : [PRODUCT_PLACEHOLDER_IMAGE];
}
