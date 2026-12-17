import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function serverClient() {
    const jar = await cookies();
    return createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
        {
            cookies: {
                getAll: () => jar.getAll(),
                setAll(items) {
                    // Server components have read-only cookies. The proxy refreshes
                    // protected pages before rendering. Route handlers can set cookies.
                    try {
                        for (const { name, value, options } of items) jar.set(name, value, options);
                    } catch (error) {
                        if (!/cookies can only be modified/i.test(error.message)) throw error;
                    }
                },
            },
        }
    );
}
