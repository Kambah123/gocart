import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { SavedProvider } from "@/components/Saved";
import "./market.css";

export default function PublicLayout({ children }) {
    return (
        <SavedProvider>
            <div className="km-store">
                <Navbar />
                {children}
                <Footer />
            </div>
        </SavedProvider>
    );
}
