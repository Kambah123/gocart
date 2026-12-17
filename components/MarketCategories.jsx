import Link from "next/link";
import { ArrowRight, LayoutGrid } from "lucide-react";
import { PRODUCT_CATEGORIES } from "@/lib/catalog/categories";

export const categories = PRODUCT_CATEGORIES.map((name, i) => ({
    name, label: ["Electronics", "Fashion", "Groceries", "Beauty", "Home & Kitchen", "Footwear", "Agriculture", "Stationery", "Other"][i] || name,
    href: "/shop?category=" + encodeURIComponent(name)
}));

export default function MarketCategories() {
    return <section className="km-section" id="categories">
        <div className="km-heading"><h2>Shop by category</h2>
            <Link href="/shop">View all <ArrowRight size={16}/></Link>
        </div>
        <div className="km-categories">
            {categories.map(({name, label, href}, i) =>
                <Link href={href} key={name} title={name}>
                    <span className={"km-bubble hue-" + i}>
                        {i === 8 ? <LayoutGrid size={33} strokeWidth={1.5}/> :
                            <span className="km-object" style={{ backgroundPosition: (i%3)*50 + "% " + Math.floor(i/3)*50 + "%" }}/>}
                    </span>{label}
                </Link>)}
        </div>
    </section>;
}
