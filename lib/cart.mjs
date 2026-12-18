export function cleanCart(input) {
  return Object.fromEntries(Object.entries(input || {}).filter(([id,q]) =>
    /^[a-z0-9-]{8,64}$/i.test(id) && !Object.hasOwn(Object.prototype,id) &&
    Number.isInteger(q) && q>0 && q<=50).slice(0,50))
}
export const cartKey = id => "km:cart:v2:" + (id || "guest")
export function mergeCart(saved,guest) {
  const items = cleanCart(saved)
  for(const [id,q] of Object.entries(cleanCart(guest))) items[id]=Math.min(50,(items[id]||0)+q)
  return cleanCart(items)
}