import Link from "next/link";
import { ArrowRight, Store } from "lucide-react";

const Newsletter = () => (
    <section className="mx-6 my-28">
        <div className="max-w-6xl mx-auto rounded-3xl bg-slate-900 px-6 py-12 sm:px-14 sm:py-16 text-white flex flex-col md:flex-row md:items-center md:justify-between gap-8">
            <div className="max-w-2xl">
                <div className="flex items-center gap-2 text-green-300 text-sm font-medium"><Store size={17} /> For local businesses</div>
                <h2 className="text-2xl sm:text-3xl font-semibold mt-4">Have a business in Kebbi?</h2>
                <p className="text-slate-300 text-sm sm:text-base leading-7 mt-3">Bring your products online, reach more customers and grow your business with a storefront on our marketplace.</p>
            </div>
            <Link href="/create-store" className="inline-flex items-center justify-center gap-2 bg-green-500 hover:bg-green-400 text-slate-950 font-medium rounded-full px-6 py-3 whitespace-nowrap transition">Start selling <ArrowRight size={17} /></Link>
        </div>
    </section>
);

export default Newsletter;
