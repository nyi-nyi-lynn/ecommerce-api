import Link from "next/link";
import { StorefrontHeader } from "@/components/storefront-header";
import { CategoryStrip } from "@/components/catalog/catalog-browser";
import { ProductCard } from "@/components/catalog/product-card";
import { products } from "@/lib/catalog-data";
import { Button } from "@/components/ui/button";

const highlights = [
  { label: "Thoughtful design", detail: "A clean, focused shopping experience." },
  { label: "Easy discovery", detail: "Find products and explore categories with ease." },
  { label: "Secure checkout", detail: "A clear path from cart to order confirmation." },
];

export default function StorefrontHomePage() {
  return (
    <main className="storefront">
      <StorefrontHeader />
      <section className="hero" id="discover">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-dot" /> THE EVERYDAY, ELEVATED</p>
          <h1>Find your next<br />favorite <em>thing.</em></h1>
          <p className="hero-description">
            A considered collection of useful, beautiful things.
            Discover a simpler way to shop what you love.
          </p>
          <Button className="primary-button" href="/products">Explore the collection <span aria-hidden="true">→</span></Button>
        </div>
        <div className="hero-art" aria-label="Decorative abstract product composition" role="img">
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-sun" />
          <div className="art-card art-card-one"><span>OBJECT<br />NO. 001</span><strong>Less,<br />but better.</strong></div>
          <div className="art-card art-card-two"><span>THE EDIT</span><strong>Made for<br />every day.</strong></div>
          <div className="art-caption">A LITTLE MORE INTENTIONAL <span>— EST. 2026</span></div>
        </div>
      </section>
      <section className="store-section">
        <div className="section-heading"><div><p className="eyebrow">FIND YOUR CATEGORY</p><h2>A good place to start.</h2></div><Link href="/products">Explore all ↗</Link></div>
        <CategoryStrip />
      </section>
      <section className="store-section">
        <div className="section-heading"><div><p className="eyebrow">A FEW GOOD THINGS</p><h2>Picked for everyday.</h2></div><Link href="/products">View all products ↗</Link></div>
        <div className="product-grid">{products.slice(0, 4).map((product) => <ProductCard key={product.id} product={product} />)}</div>
      </section>
      <section className="highlights" id="about" aria-label="Store benefits">
        {highlights.map((item, index) => (
          <article className="highlight" key={item.label}>
            <span className="highlight-number">0{index + 1}</span>
            <div><h2>{item.label}</h2><p>{item.detail}</p></div>
          </article>
        ))}
      </section>
      <footer className="site-footer">
        <span><Link href="/">northstar<span className="footer-period">.</span></Link> <span className="footer-note">A better way to find your thing.</span></span>
        <span>© 2026 NORTHSTAR STORE</span>
      </footer>
    </main>
  );
}
