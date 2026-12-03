import Image from "next/image";
import Link from "next/link";
import logo from "@/assets/kebbimart-logo.webp";

export default function BrandLogo({ className = "" }) {
    return (
        <Link href="/" aria-label="KebbiMart home" className={`inline-flex items-center shrink-0 ${className}`}>
            <Image
                src={logo}
                alt=""
                priority
                sizes="(max-width: 640px) 160px, 180px"
                className="h-auto w-[160px] object-contain sm:w-[180px]"
            />
        </Link>
    );
}
