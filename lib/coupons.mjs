export function discounted(price,percent=0) {
  return Math.round(Math.round(price*100)*(100-percent)/100)/100
}
export function usable(coupon) {
  return coupon && coupon.expiresAt > new Date() && !coupon.forMember && !coupon.forNewUser &&
    Number.isInteger(coupon.discount) && coupon.discount>0 && coupon.discount<100
}