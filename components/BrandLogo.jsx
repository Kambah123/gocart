import Image from "next/image";
import Link from "next/link";
import logo from "@/assets/kebbimart-logo.png";

export default function BrandLogo({ className = "", priority = false }) {
    return (
        <Link href="/" aria-label="KebbiMart home" className={`inline-flex items-center shrink-0 ${className}`}>
            <Image
                src={logo}
                alt="KebbiMart"
                priority={priority}
                className="h-9 w-auto sm:h-11"
            />
        </Link>
    );
}
