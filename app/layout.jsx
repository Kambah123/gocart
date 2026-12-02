import { Outfit } from "next/font/google";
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
    return (
        <html lang="en-NG">
            <body className={`${outfit.className} antialiased`}>
                <StoreProvider>
                    <Toaster />
                    {children}
                </StoreProvider>
            </body>
        </html>
    );
}
