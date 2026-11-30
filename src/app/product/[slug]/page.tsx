import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronRight, ShieldCheck, Snowflake, ThermometerSnowflake, Truck, UtensilsCrossed, Wallet } from "lucide-react";
import { getRepositories } from "@/lib/repositories";
import { getStorefront, pageContent } from "@/lib/content/server";
import { deliveryNote } from "@/lib/pricing";
import { ProductGrid } from "@/components/ProductGrid";
import { Stars } from "@/components/Stars";
import { Availability } from "@/components/Availability";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Gallery } from "./Gallery";
import { Purchase } from "./Purchase";
import { getProductKnowledge } from "@/lib/product-info";
import { ProductReviews } from "@/components/ProductReviews";
import { formatCategoryName } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await getRepositories().catalog.getProductBySlug((await params).slug);
  const knowledge = p ? getProductKnowledge(p.slug, p.name) : null;
  return {
    title: p?.name ?? "Product",
    description: p?.description || knowledge?.descriptionEn,
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [{ categories, visible: all }, commerce] = await Promise.all([getStorefront(), pageContent("commerce")]);
  const product = all.find((p) => p.slug === slug); // hidden products are not reachable
  if (!product) notFound();
  const category = categories.find((c) => c.id === product.categoryId);
  
  // Guarantee 4 related recommendations across available cuts
  const sameCat = all.filter((p) => p.categoryId === product.categoryId && p.id !== product.id);
  const otherCat = all.filter((p) => p.categoryId !== product.categoryId && p.id !== product.id);
  const related = [...sameCat, ...otherCat].slice(0, 4);

  const knowledge = getProductKnowledge(product.slug, product.name);
  const crumb = "text-ink-soft hover:text-brand hover:underline";

  return (
    <div className="container-page py-8 sm:py-10">
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm">
          <li><Link href="/shop" className={crumb}>Shop</Link></li>
          <ChevronRight size={14} className="text-ink-soft" aria-hidden />
          {category && (
            <>
              <li>
                <Link href={`/shop?category=${category.slug}`} className={crumb}>
                  {formatCategoryName(category.name)}
                </Link>
              </li>
              <ChevronRight size={14} className="text-ink-soft" aria-hidden />
            </>
          )}
          <li aria-current="page" className="font-semibold text-deep">{product.name}</li>
        </ol>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:gap-14">
        <Gallery images={product.images} name={product.name} />
        <div>
          <h1 className="text-3xl sm:text-4xl">{product.name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
            <Stars rating={product.rating} count={product.reviewCount} />
            <Availability value={product.availability} />
          </div>

          {/* Bilingual Product Description */}
          <div className="mt-5 space-y-3">
            <p className="text-base leading-relaxed text-ink-soft">
              {product.description || knowledge.descriptionEn}
            </p>
            {knowledge.descriptionBn && (
              <p className="rounded-lg bg-mint-light/50 p-3 text-sm leading-relaxed text-deep border border-mint">
                <span className="font-semibold text-brand">বাংলা বিবরণ: </span>
                {knowledge.descriptionBn}
              </p>
            )}
          </div>

          {/* Halal Reassurance Badge */}
          <div className="mt-3 flex items-center gap-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200/80 rounded-lg px-3 py-2">
            <ShieldCheck size={16} className="text-emerald-700 shrink-0" aria-hidden />
            <span>{knowledge.halalNote}</span>
          </div>

          <Purchase product={product} categoryName={formatCategoryName(category?.name)} />

          {/* Storage & Prep Instructions */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-hairline bg-surface p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-deep">
                <ThermometerSnowflake size={16} className="text-brand" aria-hidden />
                <span>Storage (সংরক্ষণ)</span>
              </div>
              <p className="mt-1.5 text-xs text-ink-soft leading-relaxed">
                {knowledge.storage}
              </p>
            </div>
            <div className="rounded-xl border border-hairline bg-surface p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-deep">
                <UtensilsCrossed size={16} className="text-brand" aria-hidden />
                <span>Cooking Prep (প্রস্তুতি)</span>
              </div>
              <p className="mt-1.5 text-xs text-ink-soft leading-relaxed">
                {knowledge.prep}
              </p>
            </div>
          </div>

          <ul className="mt-6 grid gap-3 border-t border-hairline pt-5 text-sm">
            {[
              [Snowflake, "Packed and dispatched chilled in temperature-controlled cold boxes"],
              [Truck, commerce.active ? deliveryNote(commerce) : "Delivery charge confirmed by our team (Free within 7 km)"],
              [Wallet, "Cash on delivery available across Chattogram"],
            ].map(([I, t]) => {
              const Icon = I as typeof Snowflake;
              return (
                <li key={t as string} className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-mint-light text-brand shrink-0">
                    <Icon size={18} aria-hidden />
                  </span>
                  <span className="text-ink">{t as string}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Verified Customer Reviews */}
      <div className="mt-16 sm:mt-20">
        <ProductReviews productName={product.name} slug={product.slug} />
      </div>

      {related.length > 0 && (
        <section className="mt-16 sm:mt-20" aria-labelledby="rel">
          <SectionHeading id="rel" eyebrow="Related Cuts" title="You May Also Like" />
          <div className="mt-8">
            <ProductGrid products={related} />
          </div>
        </section>
      )}
    </div>
  );
}
