import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
    if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
        return <main className="min-h-screen flex items-center justify-center p-6"><p className="max-w-xl text-center text-slate-600">Account registration is ready to configure. Add Clerk credentials from <code>.env.example</code> to enable authentication. New users receive the CUSTOMER role; privileged roles are granted only through trusted server-side administration.</p></main>;
    }
    return <main className="min-h-screen flex items-center justify-center p-6"><SignUp /></main>;
}
