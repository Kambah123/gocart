import Link from "next/link";

export default function BrandLogo({ className = "" }) {
    return (
        <Link href="/" aria-label="KebbiMart home" className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
            <svg viewBox="0 0 64 64" role="img" aria-hidden="true" className="h-10 w-10 sm:h-11 sm:w-11 shrink-0">
                <path d="M13 25V19a19 19 0 0 1 38 0v7" fill="none" stroke="#00502E" strokeWidth="5.5" strokeLinecap="round"/>
                <path d="M8 24h48v35H8z" rx="5" fill="#00502E"/>
                <path d="M20 31v22m0-11 18-11M20 42l19 11" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="square" strokeLinejoin="miter"/>
                <path d="M46 20 59 33 47 46 36 34z" fill="#F4BD24"/>
                <circle cx="47.5" cy="30" r="2" fill="#00502E"/>
            </svg>
            <span className="text-[1.65rem] sm:text-3xl font-extrabold tracking-[-0.055em] text-[#00502E]">KebbiMart</span>
        </Link>
    );
}
