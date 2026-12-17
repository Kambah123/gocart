// Only internal, known entry points may receive a post-login redirect.
export function destination(role, requested) {
    if (role === "ADMIN") return "/admin";
    if (["/cart", "/create-store", "/orders", "/profile", "/saved"].includes(requested)) return requested;
    if (role === "VENDOR") return "/store";
    return "/";
}
