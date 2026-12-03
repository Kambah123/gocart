export function getDeliveryFee(city, state) {
  return /birnin kebbi/i.test(String(city || "")) && /kebbi/i.test(String(state || "")) ? 1000 : 2000;
}

export function allocateCheckoutDeliveryFee(storeIds, fee) {
  return [...new Set(storeIds)].sort().map((storeId, index) => ({
    storeId,
    deliveryFee: index === 0 ? fee : 0,
  }));
}
