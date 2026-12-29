import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Code2, Layers3, Menu, Smartphone, ShoppingBag, X } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { UserMenu } from "@/components/UserMenu";
import { useAuthSession } from "@/lib/auth-client";
import "./service-page.css";

const whatsapp = "https://wa.me/27734219284";
const pages = {
  websites: {
    label: "WEBSITE DESIGN · SOUTH AFRICA", title: <>Websites that make<br /><em>your business</em> stand out.</>, intro: "We design and build responsive, search-friendly websites that explain what you do, earn customer trust, and make it easy to take the next step.", icon: Layers3, image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1400&q=85", alt: "Business website analytics displayed on a laptop", kicker: "A good website should look like you — and work hard for you.", points: ["Responsive layouts made for phones, tablets, and desktops", "Clear service pages and contact paths that help visitors act", "SEO-ready page structure, metadata, and performance foundations", "Business email hosting and ongoing hosting options"], cta: "Explore website packages", href: "/#packages",
  },
  applications: {
    label: "APPLICATION DEVELOPMENT · SOUTH AFRICA", title: <>Make everyday work<br /><em>work better.</em></>, intro: "Custom web and mobile apps designed around the way your customers and team actually work — not a generic template.", icon: Smartphone, image: "https://images.unsplash.com/photo-1551650975-87deedd944c3?auto=format&fit=crop&w=1400&q=85", alt: "Mobile application displayed on a smartphone", kicker: "Bring company processes and paper trails into one paperless mobile app.", points: ["Digital forms, approvals, and process tracking", "Paperless records and searchable information", "Mobile-first tools employees can use on the go", "Customer portals and dashboards tailored to your workflow"], cta: "Discuss your app idea", href: "/contact",
  },
  ecommerce: {
    label: "E-COMMERCE DEVELOPMENT · SOUTH AFRICA", title: <>A smoother way<br />to <em>sell online.</em></>, intro: "We build online stores that make it simple to present products, guide customers through checkout, and manage orders from one place.", icon: ShoppingBag, image: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1400&q=85", alt: "Customer using a card to pay for an online purchase", kicker: "A practical online shop built around the way your business sells.", points: ["Product catalogues with clear categories and product details", "Secure payment-provider integration and checkout flows", "Responsive shopping experiences across mobile and desktop", "Order enquiry and management workflows that fit your business"], cta: "Plan your online store", href: "/contact",
  },
  contact: {
    label: "CONTACT NEW SCHOOL DESIGNS", title: <>Let’s start<br /><em>a conversation.</em></>, intro: "Tell us what you’re building and we’ll help you find a useful next step.", icon: ArrowUpRight, image: "", alt: "", kicker: "", points: [], cta: "", href: "/contact",
  },
} as const;

export default function ServicePage() {
  const kind = useLocation().pathname.slice(1);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const { data: session } = useAuthSession();
  const page = kind && kind in pages ? pages[kind as keyof typeof pages] : null;
  if (!page) return <main className="service-page"><Link to="/">Return home</Link><h1>Page not found</h1></main>;
  const Icon = page.icon;

  async function submitContact(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setError("");
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      const response = await fetch("/api/forms/submit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "contact", name: data.get("name"), email: data.get("email"), message: data.get("message") }) });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error("We couldn’t send your enquiry. Please try again.");
      setSent(true);
      form.reset();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "We couldn’t send your enquiry. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return <main className="service-page">
    <header className="service-topbar"><Link to="/" className="service-brand" aria-label="New School Designs home"><BrandLogo /></Link><button className="service-menu-toggle" aria-label="Toggle navigation" onClick={() => setMenuOpen(open => !open)}>{menuOpen ? <X /> : <Menu />}</button><nav className={menuOpen ? "service-nav is-open" : "service-nav"} aria-label="Main navigation"><Link to="/">Home</Link><Link to="/websites">Websites</Link><Link to="/applications">Applications</Link><Link to="/ecommerce">E-commerce</Link>{session ? <UserMenu /> : <Link to="/portal/sign-in">Customer portal</Link>}<Link className="service-nav-cta" to="/contact">Contact us <ArrowUpRight size={15} /></Link></nav></header>
    {kind === "contact" ? <section className="service-contact"><div className="service-contact-copy"><span className="service-eyebrow">LET’S TALK · SOUTH AFRICA</span><h1>Tell us what<br /><em>you’re building.</em></h1><p>Share a little about your website, app, online store, or business goals. We’ll get back to you with a useful next step.</p><a className="service-whatsapp" href={whatsapp} target="_blank" rel="noreferrer"><Smartphone size={19} /><span>Prefer a quick chat?<strong>WhatsApp 073 421 9284</strong></span><ArrowUpRight size={18} /></a><a className="service-email" href="mailto:gerhardtpotgieter1987@gmail.com">gerhardtpotgieter1987@gmail.com</a></div><form className="service-contact-form" onSubmit={submitContact}><span className="service-eyebrow">CONTACT FORM</span><h2>Start a conversation</h2><label>Your name<input name="name" autoComplete="name" placeholder="What should we call you?" required /></label><label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@yourbusiness.co.za" required /></label><label>What are you looking to build?<textarea name="message" rows={5} placeholder="Tell us about your project…" required /></label>{error && <p className="service-form-error" role="alert">{error}</p>}{sent && <p className="service-form-success" role="status">Thanks! Your enquiry has been sent.</p>}<button className="service-button" type="submit" disabled={sending}>{sending ? "Sending…" : "Send your enquiry"}<ArrowRight size={17} /></button><small>Your enquiry will be sent securely through Splitforms.</small></form></section> : <><section className="service-hero"><div className="service-hero-copy"><Link to="/" className="service-back"><ArrowLeft size={15} /> New School Designs</Link><span className="service-eyebrow">{page.label}</span><h1>{page.title}</h1><p>{page.intro}</p><Link to={page.href} className="service-button">{page.cta}<ArrowRight size={17} /></Link></div><div className="service-hero-image"><img src={page.image} alt={page.alt} /><span className="service-image-tag"><Icon size={17} /> MADE FOR REAL WORK</span></div></section><section className="service-detail"><div className="service-detail-heading"><span className="service-eyebrow">WHAT WE BUILD</span><h2>{page.kicker}</h2></div><div className="service-detail-grid">{page.points.map((point, index) => <article key={point}><span>0{index + 1}</span><Check size={17} /><p>{point}</p></article>)}</div><div className="service-bottom-cta"><div><span className="service-eyebrow">HAVE A PROJECT IN MIND?</span><h2>Let’s make it useful.</h2></div><Link to="/contact" className="service-button">Talk to our team<ArrowUpRight size={17} /></Link></div></section></>}
    <footer className="service-footer"><Link to="/" className="service-footer-brand"><BrandLogo /></Link><nav aria-label="Service pages"><Link to="/">Home</Link><Link to="/websites">Websites</Link><Link to="/applications">Applications</Link><Link to="/ecommerce">E-commerce</Link><Link to="/contact">Contact</Link></nav><span>GOOD IDEAS DESERVE A GREAT HOME.</span><small>© {new Date().getFullYear()} New School Designs</small></footer>
  </main>;
}
