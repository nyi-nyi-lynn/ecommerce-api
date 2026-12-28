import Link from "next/link";

const highlights = [
  { label: "Thoughtful design", detail: "A clean, focused shopping experience." },
  { label: "Easy discovery", detail: "Find products and explore categories with ease." },
  { label: "Secure checkout", detail: "A clear path from cart to order confirmation." },
];

export default function StorefrontHomePage() {
  return (
    <main className="storefront">
      <header className="site-header">
        <Link className="wordmark" href="/">northstar<span>.</span></Link>
        <nav aria-label="Main navigation" className="main-nav">
          <Link href="#discover">Discover</Link>
          <Link href="#about">Our approach</Link>
        </nav>
        <Link className="header-action" href="/admin">Admin portal <span aria-hidden="true">↗</span></Link>
      </header>

      <section className="hero" id="discover">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-dot" /> THE EVERYDAY, ELEVATED</p>
          <h1>Find your next<br />favorite <em>thing.</em></h1>
          <p className="hero-description">
            A considered collection of useful, beautiful things.
            Discover a simpler way to shop what you love.
          </p>
          <Link className="primary-button" href="#about">Explore the experience <span aria-hidden="true">→</span></Link>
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
        <span>northstar<span className="footer-period">.</span> <span className="footer-note">A better way to find your thing.</span></span>
        <span>© 2026 NORTHSTAR STORE</span>
      </footer>
    </main>
  );
}
