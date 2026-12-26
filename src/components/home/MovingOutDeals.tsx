"use client";
import ObjectExplorerButton from "@/components/objects/ObjectExplorerButton";


import { useEffect, useState } from "react";
import Link from "next/link";
import { getMovingOutProducts } from "@/actions/product";
import ProductCard from "@/components/ui/ProductCard";
import { useLocation } from "@/context/LocationContext";
import styles from "./CinematicHome.module.css";

type Products = Awaited<ReturnType<typeof getMovingOutProducts>>;

export default function MovingOutDeals() {
  const { campusObj } = useLocation();
  const [budgetOnly, setBudgetOnly] = useState(false);
  const key = campusObj.name + ":" + budgetOnly;
  const [result, setResult] = useState<{ key: string; products: Products; failed: boolean } | null>(null);
  const loading = result?.key !== key;
  const products = !loading && result ? result.products : [];

  useEffect(() => {
    let active = true;
    getMovingOutProducts(campusObj.name, budgetOnly)
      .then(items => { if (active) setResult({ key, products: items, failed: false }); })
      .catch(() => { if (active) setResult({ key, products: [], failed: true }); });
    return () => { active = false; };
  }, [campusObj.name, budgetOnly, key]);

  return (
    <section className={styles.deals} aria-labelledby="moving-deals-heading">
      <div className={styles.dealsHeader}>
        <div className="flex flex-wrap items-center gap-3"><h2 id="moving-deals-heading">Moving-out deals</h2><ObjectExplorerButton collection="home" label="Explore moving-out objects in 3D"/></div>
        <div className={styles.filters} role="group" aria-label="Filter moving-out deals">
          <button type="button" className={styles.filter} aria-pressed={!budgetOnly} onClick={() => setBudgetOnly(false)}>All</button>
          <button type="button" className={styles.filter} aria-pressed={budgetOnly} onClick={() => setBudgetOnly(true)}>Under ₹500</button>
          <Link href={"/search?movingOut=true" + (budgetOnly ? "&maxPrice=499.99" : "")} className={styles.filter}>View all deals</Link>
        </div>
      </div>
      <div aria-live="polite" aria-busy={loading}>
        {loading ? <div className={styles.empty} role="status">Loading campus listings…</div> :
          products.length === 0 ? <div className={styles.empty}>
            <p>{result?.failed ? "Could not load listings. Browse the marketplace instead." : "No matching moving-out listings at " + campusObj.shortName + " right now."}</p>
            <Link href="/search">Browse campus listings</Link>
          </div> :
          <div className={styles.dealsGrid}>{products.map(product => (
            <ProductCard key={product.id} id={product.id} title={product.title} price={product.price}
              image={product.images?.[0] || ""} createdAt={product.createdAt} isUrgent={product.isUrgent}
              isVerified={product.seller?.isVerified || false} listingType={product.listingType as "SELL" | "RENT" | "SERVICE"}
              condition={product.condition} categoryId={product.categoryId} subcategoryId={product.subcategoryId || ""}
              sellerId={product.sellerId} seller={product.seller} />
          ))}</div>}
      </div>
    </section>
  );
}
