// Order lifecycle rules shared by API routes and UI.
// The enum in prisma/schema.prisma already contains these four states, so the
// fulfilment loop needs no schema change.

export const ORDER_STATUSES = ["ORDER_PLACED", "PROCESSING", "SHIPPED", "DELIVERED"];

export const ORDER_STATUS_LABELS = {
    ORDER_PLACED: "Order placed",
    PROCESSING: "Processing",
    SHIPPED: "Shipped",
    DELIVERED: "Delivered",
};

// Forward-only. No cancellation state exists in the schema yet, so a mistaken
// transition must be corrected by an administrator in the database.
const NEXT_STATUS = {
    ORDER_PLACED: ["PROCESSING"],
    PROCESSING: ["SHIPPED"],
    SHIPPED: ["DELIVERED"],
    DELIVERED: [],
};

export function isOrderStatus(value) {
    return ORDER_STATUSES.includes(value);
}

export function canTransition(from, to) {
    return (NEXT_STATUS[from] || []).includes(to);
}

export function nextStatus(status) {
    return (NEXT_STATUS[status] || [])[0] || null;
}

export function statusLabel(status) {
    return ORDER_STATUS_LABELS[status] || String(status || "").replace(/_/g, " ").toLowerCase();
}

// 0-based position in the fulfilment timeline, -1 when unknown.
export function statusProgress(status) {
    return ORDER_STATUSES.indexOf(status);
}

// A cash-on-delivery order is only paid once it has been handed over.
export function paymentPatchForTransition(order, nextStatusValue) {
    if (nextStatusValue === "DELIVERED" && order.paymentMethod === "COD" && !order.isPaid) {
        return { isPaid: true };
    }
    return {};
}

export function awaitingPayment(order) {
    return order.paymentMethod !== "COD" && !order.isPaid;
}
