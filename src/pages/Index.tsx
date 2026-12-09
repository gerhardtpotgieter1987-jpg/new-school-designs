import { useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Code2, Layers3, Menu, Smartphone, X } from "lucide-react";

const whatsapp = "https://wa.me/27734219284";
const packages = [
  { name: "Starter", price: "799", pages: "1-page website", description: "A confident first step for your business.", features: ["Single-page website", "SEO optimised", "Mobile responsive", "Domain & hosting not included"] },
  { name: "Growth", price: "1,499", pages: "3-page website", description: "Room to tell your story and grow.", features: ["Three custom pages", "SEO optimised", "Contact page", "Mobile responsive"], popular: true },
  { name: "Pro", price: "1,999", pages: "5-page website", description: "A complete online home for your brand.", features: ["Five custom pages", "SEO optimised", "Contact page", "Mobile responsive"] },
];

const Index = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sent, setSent] = useState(false);

  function submitLead(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const message = `Hi New School Designs! I'm ${form.get("name")}. ${form.get("message")} You can reach me at ${form.get("email")}.`;
    window.open(`${whatsapp}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
    setSent(true);
  }

  return (
    <main className="site-shell">
      <header className="topbar">
        <a href="#home" className="brand" aria-label="New School Designs home"><img src="/new-school-designs-logo.png" alt="New School Designs — Website and App Development" /></a>
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">{menuOpen ? <X /> : <Menu />}</button>
        <nav className={menuOpen ? "nav-links open" : "nav-links"}>
          <a href="#services" onClick={() => setMenuOpen(false)}>What we do</a><a href="#packages" onClick={() => setMenuOpen(false)}>Packages</a><a href="#about" onClick={() => setMenuOpen(false)}>Our approach</a>
          <a href="#contact" className="nav-cta" onClick={() => setMenuOpen(false)}>Let’s talk <ArrowUpRight size={16} /></a>
        </nav>
      </header>

      <section className="hero" id="home">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-dot" /> Independent digital studio · South Africa</span>
          <h1>Your next big<br /><span>thing starts</span> online.</h1>
          <p>Websites and apps that make your business look the part—and work hard behind the scenes.</p>
          <div className="hero-actions"><a className="button-primary" href={whatsapp} target="_blank" rel="noreferrer">Book a free consultation <ArrowRight size={18} /></a><a className="text-link" href="#packages">Explore packages <ArrowDown size={16} /></a></div>
          <div className="hero-proof"><div className="proof-mark">NS</div><span>Thoughtful design.<br /><strong>Built around your business.</strong></span><span className="proof-line" /><span className="proof-index">01 / 03</span></div>
        </div>
        <div className="hero-art" aria-label="A creative studio with a website and mobile app mockup">
          <img className="studio-photo" src="https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1400&q=85" alt="A thoughtfully designed creative workspace with a laptop" />
          <div className="art-label">DESIGN THAT<br />DOES MORE <span>↗</span></div>
          <div className="browser-card"><div className="browser-top"><i /><i /><i /><span>yourbrand.co.za</span></div><div className="browser-content"><span>GOOD IDEAS<br />DESERVE A<br /><b>GREAT HOME.</b></span><div className="browser-shape" /></div><div className="browser-footer">A better kind of online.</div></div>
          <div className="phone-card"><div className="phone-notch" /><div className="phone-logo">NS.</div><div className="phone-lines"><i /><i /><i /></div><div className="phone-button" /></div>
          <div className="art-sticker">MADE<br />FOR YOU</div>
          <div className="hero-caption">WE MAKE DIGITAL FEEL HUMAN <span>✳</span></div>
        </div>
      </section>

      <section className="intro-strip"><span>01 — GOOD DESIGN IS GOOD BUSINESS</span><p>Small business or big idea, <strong>you deserve a digital presence that feels like you.</strong></p><a href="#services" aria-label="Explore services"><ArrowDown /></a></section>

      <section className="services section-wrap" id="services">
        <div className="section-heading"><div><span className="eyebrow">A little bit of everything, done well</span><h2>From first click<br />to <em>what’s next.</em></h2></div><p>We bring the design and the development together, so your digital presence looks beautiful and works beautifully.</p></div>
        <div className="service-grid">
          <article className="service-card service-cream"><span className="service-num">01 / WEBSITE</span><div className="service-icon"><Layers3 /></div><h3>Websites with<br />a point of view.</h3><p>Fast, responsive websites that tell your story, build trust, and help the right people find you.</p><a href="#packages">Explore websites <ArrowUpRight size={17} /></a><div className="service-decoration">W.</div></article>
          <article className="service-card service-coral"><span className="service-num">02 / APPLICATIONS</span><div className="service-icon"><Smartphone /></div><h3>Apps that fit<br />real life.</h3><p>Custom mobile and web apps, designed around the way your customers and team actually work.</p><a href="#contact">Tell us your idea <ArrowUpRight size={17} /></a><div className="service-decoration">A.</div></article>
          <article className="service-card service-ink"><span className="service-num">03 / DEVELOPMENT</span><div className="service-icon"><Code2 /></div><h3>Good thinking.<br />Solid build.</h3><p>From the front end to the back end, we build digital tools made to last and grow with you.</p><a href="#contact">Let’s make it happen <ArrowUpRight size={17} /></a><div className="service-decoration">&lt;/&gt;</div></article>
        </div>
      </section>

      <section className="pricing-section" id="packages">
        <div className="section-wrap"><div className="pricing-heading"><div><span className="eyebrow">Straightforward starts here</span><h2>Pick your<br /><em>starting point.</em></h2></div><p>Clear packages for getting your business online. Every project starts with a conversation, so we can make sure it’s the right fit.</p></div>
          <div className="pricing-grid">{packages.map((pack, i) => <article className={`price-card ${pack.popular ? "featured" : ""}`} key={pack.name}><div className="price-top"><span className="package-number">0{i + 1} / PACKAGE</span>{pack.popular && <span className="popular-tag">MOST POPULAR</span>}</div><h3>{pack.name}</h3><p className="package-description">{pack.description}</p><div className="price"><span>R</span>{pack.price}<small> once-off</small></div><div className="card-rule" /><ul>{pack.features.map(feature => <li key={feature}><Check size={16} />{feature}</li>)}</ul><a className={pack.popular ? "button-primary" : "button-outline"} href={`${whatsapp}?text=${encodeURIComponent(`Hi! I'm interested in the ${pack.name} website package.`)}`} target="_blank" rel="noreferrer">Choose {pack.name} <ArrowRight size={16} /></a></article>)}</div>
          <div className="maintenance"><div><span className="eyebrow">A little help, ongoing</span><h3>Keep things running smoothly.</h3><p>Website maintenance to keep your site up to date and in good shape.</p></div><div className="maintenance-price"><strong>R299</strong><span>per month</span></div><a href={`${whatsapp}?text=${encodeURIComponent("Hi! Tell me more about website maintenance.")}`} target="_blank" rel="noreferrer" aria-label="Ask about maintenance"><ArrowUpRight /></a></div>
          <div className="custom-note"><span>HAVE A BIGGER IDEA?</span><p>Custom websites, e-commerce, mobile apps and front- or back-end development are quoted to fit your project.</p><a href="#contact">Let’s talk scope <ArrowRight size={16} /></a></div>
          <p className="pricing-footnote">All prices in South African rand. Starter package requires your own domain and hosting, which are not included.</p>
        </div>
      </section>

      <section className="approach section-wrap" id="about"><div className="approach-visual"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="approach-monogram">N<span>S</span></div><span className="orbit-tag tag-one">THOUGHTFUL BY DESIGN</span><span className="orbit-tag tag-two">BUILT TO WORK</span><div className="approach-star">✳</div></div><div className="approach-copy"><span className="eyebrow">The New School difference</span><h2>Smart work.<br /><em>No funny business.</em></h2><p>We believe good digital design should be clear, considered, and useful. No jargon-filled process. No one-size-fits-all templates. Just a real conversation and work built around what you need.</p><div className="approach-points"><div><span>01</span><p><strong>Listen first</strong><br />We get to know your goals before we open a design tool.</p></div><div><span>02</span><p><strong>Make it make sense</strong><br />Every choice has a purpose. Every detail earns its place.</p></div><div><span>03</span><p><strong>Build for what’s next</strong><br />Your site should grow right alongside your business.</p></div></div></div></section>

      <section className="contact-section" id="contact"><div className="contact-inner"><div className="contact-copy"><span className="eyebrow">Your idea looks good from here</span><h2>Let’s make<br />something <em>matter.</em></h2><p>Tell us a little about what you have in mind. We’ll get back to you with a good next step.</p><a className="contact-whatsapp" href={whatsapp} target="_blank" rel="noreferrer"><span className="wa-bubble">↗</span><span>Prefer a quick chat?<strong>WhatsApp 073 421 9284</strong></span><ArrowUpRight /></a></div><form className="contact-form" onSubmit={submitLead}><label>Your name<input name="name" placeholder="What should we call you?" required /></label><label>Email address<input name="email" type="email" placeholder="you@yourbusiness.co.za" required /></label><label>What are you looking to build?<textarea name="message" placeholder="A new website, an app idea, a little of both…" rows={3} required /></label><button className="button-primary" type="submit">{sent ? "Opening WhatsApp…" : "Send your enquiry"}<ArrowRight size={18} /></button><small>Submitting opens a pre-filled WhatsApp message so we can reply directly.</small></form></div></section>
      <footer className="footer"><a href="#home" className="footer-brand"><img src="/new-school-designs-logo.png" alt="New School Designs" /></a><span>GOOD IDEAS DESERVE A GREAT HOME.</span><a href="#home" className="back-top">BACK TO TOP ↑</a><small>© {new Date().getFullYear()} New School Designs</small></footer>
    </main>
  );
};

export default Index;
