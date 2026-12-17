import { redirect } from "next/navigation";
import { serverClient } from "@/lib/auth/server";
import RecoveryForm from "@/components/RecoveryForm";

export const dynamic = "force-dynamic";

export default async function ResetPassword() {
    const client = await serverClient();
    const { data, error } = await client.auth.getUser();
    if (error || !data?.user) redirect("/forgot-password?expired=1");
    return <RecoveryForm userId={data.user.id} />;
}
