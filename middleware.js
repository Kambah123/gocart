import { auth } from "@/lib/auth/server";

export default auth.middleware({
    loginUrl: "/sign-in",
});

export const config = {
    matcher: ["/orders/:path*", "/create-store", "/store/:path*", "/admin/:path*"],
};
