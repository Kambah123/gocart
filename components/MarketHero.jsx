import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ArrowRight, Truck, Store, Wallet } from "lucide-react";

export default function MarketHero() {
    return <>
        <section className="km-hero">
            <picture>
                <source media="(max-width: 520px)" srcSet="/market/portrait-540.webp" />
                <Image src="/market/portrait-1080.webp" className="km-photo" alt=""
                    width={1080} height={1440} loading="eager" fetchPriority="high" />
            </picture>
            <div className="km-copy">
                <p className="km-kicker"><span/> Made for Kebbi</p>
                <h1>Shop local.<br/><em>Discover more.</em></h1>
                <p className="km-intro">Find everyday essentials and fresh picks from independent shops across Kebbi State.</p>
                <Link href="/shop" className="km-primary">Shop now <ArrowRight size={19}/></Link>
            </div>
        </section>
        <div className="km-benefits">
            <div><Truck/><p><strong>Local delivery</strong><span>₦1,000 in Birnin Kebbi</span></p></div>
            <div><Wallet/><p><strong>Pay on delivery</strong><span>Choose cash at checkout</span></p></div>
            <Link href="/create-store"><Store/><p><strong>Sell on KebbiMart <ArrowUpRight size={15}/></strong><span>Open your own storefront</span></p></Link>
        </div>
    </>;
}
