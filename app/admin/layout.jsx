import AdminLayout from "@/components/admin/AdminLayout";
import { redirect } from "next/navigation";
import { AuthorizationError, requireRole } from "@/lib/auth/authorization";

export const dynamic = "force-dynamic";
export const metadata = {
    title: "KebbiMart | Admin",
    description: "KebbiMart | Admin",
};

export default async function RootAdminLayout({ children }) {
    try {
        await requireRole("ADMIN");
    } catch (error) {
        if (error instanceof AuthorizationError) redirect(error.message === "Authentication required." ? "/sign-in" : "/");
        throw error;
    }
    return <AdminLayout>{children}</AdminLayout>;
}
