import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
    if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
        return <SetupNotice />;
    }
    return <main className="min-h-screen flex items-center justify-center p-6"><SignIn /></main>;
}

function SetupNotice() {
    return <main className="min-h-screen flex items-center justify-center p-6"><p className="max-w-xl text-center text-slate-600">Sign-in is ready to configure. Add Clerk credentials from <code>.env.example</code> to enable authentication.</p></main>;
}
