import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const protectedPrefixes = ["/orders", "/create-store", "/store", "/admin"];
const isProtectedPath = (pathname) => protectedPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

const clerkHandler = clerkMiddleware(async (auth, request) => {
    if (!isProtectedPath(request.nextUrl.pathname)) return NextResponse.next();
    if (!process.env.CLERK_SECRET_KEY || !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
        return new NextResponse("Authentication is not configured. Set Clerk credentials to access this route.", { status: 503 });
    }
    await auth.protect();
});

export default function middleware(request, event) {
    if (!process.env.CLERK_SECRET_KEY || !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
        if (isProtectedPath(request.nextUrl.pathname)) {
            return new NextResponse("Authentication is not configured. Set Clerk credentials to access this route.", { status: 503 });
        }
        return NextResponse.next();
    }
    return clerkHandler(request, event);
}

export const config = {
    matcher: ["/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)", "/(api|trpc)(.*)"],
};
