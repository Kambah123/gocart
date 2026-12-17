import StoreLayout from "@/components/store/StoreLayout";
import { redirect } from "next/navigation";
import { AuthorizationError, requireRole } from "@/lib/auth/authorization";

export const dynamic = "force-dynamic";
export const metadata = {
    title: "KebbiMart | Store Dashboard",
    description: "KebbiMart | Store Dashboard",
};

export default async function RootAdminLayout({ children }) {
    try {
        await requireRole("VENDOR", "ADMIN");
    } catch (error) {
        if (error instanceof AuthorizationError) redirect(error.message === "Authentication required." ? "/sign-in" : "/");
        throw error;
    }
    return <StoreLayout>{children}</StoreLayout>;
}
