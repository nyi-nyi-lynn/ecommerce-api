import Link from "next/link";
import { StorefrontHeader } from "@/components/storefront-header";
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
          <Button className="primary-button" href="#about">Explore the experience <span aria-hidden="true">→</span></Button>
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
