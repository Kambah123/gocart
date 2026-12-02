import { Outfit } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "react-hot-toast";
import StoreProvider from "@/app/StoreProvider";
import "./globals.css";

const outfit = Outfit({ subsets: ["latin"], weight: ["400", "500", "600"] });

export const metadata = {
    title: "KebbiMart | Shop local, discover more",
    description: "Discover products from local businesses and independent sellers across Kebbi State, Nigeria.",
    applicationName: "KebbiMart",
};

export default function RootLayout({ children }) {
    const content = (
        <StoreProvider>
            <Toaster />
            {children}
        </StoreProvider>
    );
    return (
        <html lang="en-NG">
            <body className={`${outfit.className} antialiased`}>
                {process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ? <ClerkProvider>{content}</ClerkProvider> : content}
            </body>
        </html>
    );
}
