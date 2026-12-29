import { useEffect, useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Code2, Layers3, Menu, Smartphone, X } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { UserMenu } from "@/components/UserMenu";
import { useAuthSession } from "@/lib/auth-client";
import { authClient } from "@/lib/auth-client";

const whatsapp = "https://wa.me/27734219284";
const packages = [
  { name: "Starter", price: "499", pages: "1-page website", description: "A confident first step for your business, with hosting and maintenance included.", features: ["Single-page website", "SEO optimised", "Mobile responsive", "Hosting & maintenance — R499/month", "20 business email addresses included"], recurring: true },
  { name: "Growth", price: "1,499", pages: "3-page website", description: "Room to tell your story and grow.", features: ["Three custom pages", "SEO optimised", "Contact page", "Mobile responsive", "Hosting & maintenance — R499/month", "20 business email addresses included"], popular: true },
  { name: "Pro", price: "1,999", pages: "5-page website", description: "A complete online home for your brand.", features: ["Five custom pages", "SEO optimised", "Contact page", "Mobile responsive", "Hosting & maintenance — R499/month", "20 business email addresses included"] },
];

const Index = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [checkout, setCheckout] = useState<{ label: string; packageName?: string; subscription?: boolean; free?: boolean; attachSubscription?: boolean } | null>(null);
  const [checkoutEmail, setCheckoutEmail] = useState("");
  const [checkoutName, setCheckoutName] = useState("");
  const [checkoutPhone, setCheckoutPhone] = useState("");
  const [checkoutBusiness, setCheckoutBusiness] = useState("");
  const [checkoutPassword, setCheckoutPassword] = useState("");
  const [checkoutConfirmPassword, setCheckoutConfirmPassword] = useState("");
  const [customAmount, setCustomAmount] = useState("");
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [legalAccepted, setLegalAccepted] = useState({ terms: false, privacy: false, refunds: false });
  const [paymentNotice, setPaymentNotice] = useState("");
  const { data: session } = useAuthSession();

  useEffect(() => {
    const payment = new URLSearchParams(window.location.search).get("payment");
    if (payment === "success") setPaymentNotice("Payment confirmed — thank you!");
    if (payment === "failed") setPaymentNotice("Payment wasn’t completed. You can try again or contact us on WhatsApp.");
    if (payment) window.history.replaceState({}, "", `${window.location.pathname}${window.location.hash}`);
  }, []);

  useEffect(() => {
    const payment = new URLSearchParams(window.location.search).get("payment");
    if (payment === "success") {
      const pending = localStorage.getItem("pendingSignup");
      if (pending) {
        try {
          const signup = JSON.parse(pending);
          fetch("/api/forms/submit", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ type: "signup", signup }),
          }).then(async (response) => {
            if (!response.ok) throw new Error("Your payment succeeded, but we couldn’t send the signup details.");
            localStorage.removeItem("pendingSignup");
            if (signup.attachSubscription) {
              setPaymentNotice("Website payment confirmed. Opening your R499/month hosting and maintenance subscription…");
              const subscriptionResponse = await fetch("/api/paystack/initialize", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: signup.email, name: signup.name, phone: signup.phone, businessName: signup.businessName, subscription: "maintenance", packageName: `Hosting and maintenance — ${signup.package}`, acceptedPolicies: signup.acceptedPolicies }),
              });
              const result = await subscriptionResponse.json();
              if (!subscriptionResponse.ok || typeof result.authorization_url !== "string") throw new Error(result.statusMessage ?? "Couldn’t open your monthly subscription checkout.");
              window.location.assign(result.authorization_url);
            }
          }).catch((error) => {
            setPaymentNotice(error instanceof Error ? error.message : "We couldn’t complete the next checkout step.");
          });
        } catch {
          localStorage.removeItem("pendingSignup");
        }
      }
    }
  }, []);

  async function startCheckout(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCheckoutBusy(true);
    setCheckoutError("");

    if (checkoutPassword !== checkoutConfirmPassword) {
      setCheckoutError("Passwords do not match.");
      setCheckoutBusy(false);
      return;
    }

    if (checkoutPassword.length < 8) {
      setCheckoutError("Password must be at least 8 characters.");
      setCheckoutBusy(false);
      return;
    }

    try {
      await authClient.signUp.email({
        email: checkoutEmail,
        password: checkoutPassword,
        name: checkoutName,
      });
    } catch (authError) {
      const authMessage = authError instanceof Error ? authError.message : "Sign-up failed.";
      if (!authMessage.includes("already exists") && !authMessage.includes("already registered")) {
        setCheckoutError(authMessage);
        setCheckoutBusy(false);
        return;
      }
    }

    if (checkout?.free) {
      try {
        const response = await fetch("/api/forms/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "signup",
            signup: {
              name: checkoutName,
              email: checkoutEmail,
              phone: checkoutPhone,
              businessName: checkoutBusiness,
              package: checkout.label,
              paymentType: "Free Starter package — 12 months hosting and maintenance included",
            },
          }),
        });
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.statusMessage ?? "We couldn’t submit your Starter signup. Please try again.");
        setCheckout(null);
        setPaymentNotice("Your free Starter package request is in! We’ll be in touch to get your website started.");
      } catch (error) {
        setCheckoutError(error instanceof Error ? error.message : "We couldn’t submit your Starter signup. Please try again.");
      } finally {
        setCheckoutBusy(false);
      }
      return;
    }

    try {
      const response = await fetch("/api/paystack/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: checkoutEmail,
          name: checkoutName,
          phone: checkoutPhone,
          businessName: checkoutBusiness,
          acceptedPolicies: Object.keys(legalAccepted).filter(key => legalAccepted[key as keyof typeof legalAccepted]),
          ...(checkout?.subscription ? { subscription: "maintenance" } : { packageName: checkout?.packageName }),
        }),
      });
      let result;
      try {
        result = await response.json();
      } catch {
        result = {};
      }
      let errorMessage = "We couldn’t start checkout. Please try again.";
      if (typeof result.statusMessage === "string") {
        errorMessage = result.statusMessage;
      } else if (typeof result.message === "string") {
        errorMessage = result.message;
      }
      if (!response.ok || typeof result.authorization_url !== "string") {
        throw new Error(errorMessage);
      }
      localStorage.setItem(
        "pendingSignup",
        JSON.stringify({
          name: checkoutName,
          email: checkoutEmail,
          phone: checkoutPhone,
          businessName: checkoutBusiness,
          package: checkout?.label ?? "Website package",
          paymentType: checkout?.subscription ? "Hosting and maintenance subscription — R499/month, recurring monthly" : "Once-off package payment",
          attachSubscription: checkout?.attachSubscription ?? false,
          acceptedPolicies: Object.keys(legalAccepted).filter(key => legalAccepted[key as keyof typeof legalAccepted]),
        })
      );
      window.location.assign(result.authorization_url);
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : "We couldn’t start checkout. Please try again.");
      setCheckoutBusy(false);
    }
  }

  async function submitLead(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setSendError("");
    const formElement = event.currentTarget;
    const data = new FormData(formElement);
    try {
      const response = await fetch("/api/forms/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "contact", name: data.get("name"), email: data.get("email"), message: data.get("message") }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error("Something went wrong. Try again.");
      }
      if (result.payment_url) {
        window.location.href = result.payment_url;
        return;
      }
      setSent(true);
      formElement.reset();
    } catch {
      setSendError("Something went wrong. Try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="site-shell">
      {paymentNotice && <p className="payment-notice" role="status">{paymentNotice}</p>}
      {checkout && <div className="checkout-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCheckout(null); }}><form className="checkout-dialog" onSubmit={startCheckout} aria-labelledby="checkout-title"><button className="checkout-close" type="button" aria-label="Close checkout" onClick={() => setCheckout(null)}>×</button><span className="eyebrow">Secure checkout with Paystack</span><h3 id="checkout-title">{checkout.label}</h3>{checkout.subscription ? <p>R499 per month in ZAR for hosting and website maintenance. Your subscription renews monthly.</p> : checkout.free ? <p>Your Starter website includes hosting and maintenance for 12 months at no cost.</p> : checkout.packageName ? <p>Pay R{packages.find(item => item.name === checkout.packageName)?.price} once-off in ZAR.{checkout.attachSubscription ? " After payment, you’ll continue to the R499/month recurring hosting and maintenance checkout." : ""}</p> : <label>Amount in ZAR<input type="number" min="10" max="200000" step="0.01" required value={customAmount} onChange={event => setCustomAmount(event.target.value)} placeholder="Enter amount (R10–R200,000)" /></label>}<p className="checkout-portal-note">Buying this product creates your customer portal login with the email and password below — no separate sign-up needed.</p><fieldset className="checkout-legal"><legend>Accept all documents to continue</legend><label><input type="checkbox" required checked={legalAccepted.terms} onChange={event => setLegalAccepted(current => ({ ...current, terms: event.target.checked }))} />I agree to the <a href="/legal/terms" target="_blank" rel="noreferrer">Terms of Service</a></label><label><input type="checkbox" required checked={legalAccepted.privacy} onChange={event => setLegalAccepted(current => ({ ...current, privacy: event.target.checked }))} />I agree to the <a href="/legal/privacy" target="_blank" rel="noreferrer">Privacy Policy</a></label><label><input type="checkbox" required checked={legalAccepted.refunds} onChange={event => setLegalAccepted(current => ({ ...current, refunds: event.target.checked }))} />I agree to the <a href="/legal/refunds" target="_blank" rel="noreferrer">Refund &amp; Cancellation Policy</a></label></fieldset><label>Your name<input type="text" required maxLength={120} value={checkoutName} onChange={event => setCheckoutName(event.target.value)} autoComplete="name" /></label><label>Email address<input type="email" required maxLength={254} value={checkoutEmail} onChange={event => setCheckoutEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" /></label><label>Phone number<input type="tel" required maxLength={30} value={checkoutPhone} onChange={event => setCheckoutPhone(event.target.value)} autoComplete="tel" /></label><label>Business name<input type="text" required maxLength={120} value={checkoutBusiness} onChange={event => setCheckoutBusiness(event.target.value)} autoComplete="organization" /></label><label>Create portal password<input type="password" required minLength={8} maxLength={128} value={checkoutPassword} onChange={event => setCheckoutPassword(event.target.value)} autoComplete="new-password" /></label><label>Repeat portal password<input type="password" required minLength={8} maxLength={128} value={checkoutConfirmPassword} onChange={event => setCheckoutConfirmPassword(event.target.value)} autoComplete="new-password" /></label>{checkoutError && <p className="checkout-error" role="alert">{checkoutError}</p>}<button className="button-primary" type="submit" disabled={checkoutBusy}>{checkoutBusy ? "Opening secure checkout…" : checkout?.free ? "Request my free Starter website" : checkout?.subscription ? "Continue to recurring checkout" : "Continue to Paystack"}<ArrowRight size={17} /></button><small>Card and other available payment methods are handled securely by Paystack.</small></form></div>}
      <header className="topbar">
        <a href="#home" className="brand" aria-label="New School Designs home"><BrandLogo /></a>
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">{menuOpen ? <X /> : <Menu />}</button>
        <nav className={menuOpen ? "nav-links open" : "nav-links"}>
          <a href="#services" onClick={() => setMenuOpen(false)}>What we do</a><a href="#packages" onClick={() => setMenuOpen(false)}>Packages</a><a href="#about" onClick={() => setMenuOpen(false)}>Our approach</a>
          {session ? <UserMenu /> : <a href="/portal/sign-in" className="nav-cta" onClick={() => setMenuOpen(false)}>Customer portal <ArrowUpRight size={16} /></a>}
          <a href="#contact" className="nav-cta" onClick={() => setMenuOpen(false)}>Let’s talk <ArrowUpRight size={16} /></a>
        </nav>
      </header>

      <section className="hero" id="home">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-dot" /> Website design &amp; custom apps · South Africa</span>
          <h1>Websites and apps<br /><span>built for</span> your business.</h1>
          <p>Custom small business websites, web and mobile apps, and reliable hosting and maintenance for businesses across South Africa.</p>
          <div className="hero-actions"><a className="button-primary" href={whatsapp} target="_blank" rel="noreferrer">Book a free consultation <ArrowRight size={18} /></a><a className="text-link" href="#packages">Explore packages <ArrowDown size={16} /></a></div>
          <div className="hero-proof"><div className="proof-mark">NS</div><span>Thoughtful design.<br /><strong>Built around your business.</strong></span><span className="proof-line" /><span className="proof-index">01 / 03</span></div>
        </div>
        <div className="hero-art" aria-label="A creative studio with a website and mobile app mockup">
          <img className="studio-photo" src="https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1400&q=85" alt="A thoughtfully designed creative workspace with a laptop" fetchPriority="high" />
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
          <article className="service-card service-coral"><span className="service-num">02 / APPLICATIONS</span><div className="service-icon"><Smartphone /></div><h3>Apps that fit<br />real life.</h3><p>Custom mobile and web apps, designed around the way your customers and team actually work. All your company processes and paper trails, easily captured in one paperless mobile app on your employees’ phones.</p><a href="#contact">Tell us your idea <ArrowUpRight size={17} /></a><div className="service-decoration">A.</div></article>
          <article className="service-card service-ink"><span className="service-num">03 / DEVELOPMENT</span><div className="service-icon"><Code2 /></div><h3>Good thinking.<br />Solid build.</h3><p>From the front end to the back end, we build digital tools made to last and grow with you.</p><a href="#contact">Let’s make it happen <ArrowUpRight size={17} /></a><div className="service-decoration">&lt;/&gt;</div></article>
        </div>
      </section>

      <section className="pricing-section" id="packages">
        <div className="section-wrap"><div className="pricing-heading"><div><span className="eyebrow">Straightforward starts here</span><h2>Pick your<br /><em>starting point.</em></h2></div><p>Clear packages for getting your business online. Every project starts with a conversation, so we can make sure it’s the right fit.</p></div>
          <div className="pricing-grid">{packages.map((pack, i) => <article className={`price-card ${pack.popular ? "featured" : ""}`} key={pack.name}><div className="price-top"><span className="package-number">0{i + 1} / PACKAGE</span>{pack.popular && <span className="popular-tag">MOST POPULAR</span>}</div><h3>{pack.name}</h3><p className="package-description">{pack.description}</p><div className="price"><><span>R</span>{pack.price}<small>{pack.recurring ? " per month · recurring" : " once-off"}</small></></div><div className="card-rule" /><ul>{pack.features.map(feature => <li key={feature}><Check size={16} />{feature}</li>)}</ul><button className={`package-pay ${pack.popular ? "button-primary" : "button-outline"}`} type="button" onClick={() => { setCheckout({ label: pack.name, packageName: pack.name, subscription: pack.name === "Starter", attachSubscription: pack.name === "Growth" || pack.name === "Pro" }); setLegalAccepted({ terms: false, privacy: false, refunds: false }); setCheckoutError(""); }}>{pack.name === "Starter" ? "Subscribe to Starter" : `Pay for ${pack.name}`} <ArrowRight size={16} /></button></article>)}</div>
          <p className="pricing-footnote">All prices in South African rand. Growth and Pro website fees are once-off; hosting and maintenance are billed at R499 per month.</p>
        </div>
      </section>

      <section className="approach section-wrap" id="about"><div className="approach-visual"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="approach-monogram">N<span>S</span></div><span className="orbit-tag tag-one">THOUGHTFUL BY DESIGN</span><span className="orbit-tag tag-two">BUILT TO WORK</span><div className="approach-star">✳</div></div><div className="approach-copy"><span className="eyebrow">The New School difference</span><h2>Smart work.<br /><em>No funny business.</em></h2><p>We believe good digital design should be clear, considered, and useful. No jargon-filled process. No one-size-fits-all templates. Just a real conversation and work built around what you need.</p><div className="approach-points"><div><span>01</span><p><strong>Listen first</strong><br />We get to know your goals before we open a design tool.</p></div><div><span>02</span><p><strong>Make it make sense</strong><br />Every choice has a purpose. Every detail earns its place.</p></div><div><span>03</span><p><strong>Build for what’s next</strong><br />Your site should grow right alongside your business.</p></div></div></div></section>

      <section className="contact-section" id="contact"><div className="contact-inner"><div className="contact-copy"><span className="eyebrow">Your idea looks good from here</span><h2>Let’s make<br />something <em>matter.</em></h2><p>Tell us a little about what you have in mind. We’ll get back to you with a good next step.</p><a className="contact-whatsapp" href={whatsapp} target="_blank" rel="noreferrer" aria-label="Open WhatsApp chat with New School Designs"><span className="wa-bubble"><svg viewBox="0 0 24 24" role="img" aria-label="WhatsApp" fill="currentColor" width="19" height="19"><path d="M20.52 3.48A11.82 11.82 0 0 0 12.1 0C5.52 0 .17 5.35.17 11.93c0 2.1.55 4.15 1.59 5.96L.07 24l6.27-1.65a11.93 11.93 0 0 0 5.75 1.47h.01c6.58 0 11.93-5.35 11.93-11.93 0-3.19-1.24-6.19-3.51-8.41ZM12.1 21.8h-.01a9.9 9.9 0 0 1-5.04-1.38l-.36-.21-3.72.98.99-3.63-.24-.37a9.9 9.9 0 0 1-1.52-5.26c0 5.47 4.45 9.92 9.92 9.92a9.85 9.85 0 0 1 7.02 2.91 9.85 9.85 0 0 1 2.9 7.02c0 5.47-4.45 9.92-9.92 9.92Zm5.45-7.43c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.47-.89-.8-1.49-1.78-1.67-2.08-.17-.3-.02-.46.13-.61.14-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.21 5.08 4.5.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.29.17-1.42-.08-.13-.27-.2-.57-.35Z" /></svg></span><span>Prefer a quick chat?<span className="whatsapp-number">WhatsApp 073 421 9284</span></span><ArrowUpRight /></a></div><form className="contact-form" onSubmit={submitLead}><label>Your name<input name="name" placeholder="What should we call you?" required /></label><label>Email address<input name="email" type="email" placeholder="you@yourbusiness.co.za" required /></label><label>What are you looking to build?<textarea name="message" placeholder="A new website, an app idea, a little of both…" rows={3} required /></label><button className="button-primary" type="submit" disabled={sending}>{sending ? "Sending…" : sent ? "Enquiry sent" : "Send your enquiry"}<ArrowRight size={18} /></button><small aria-live="polite">{sendError || (sent ? "Thanks! Your enquiry has been sent." : "Your enquiry will be sent securely through Splitforms.")}</small></form></div></section>
      <footer className="footer"><a href="#home" className="footer-brand"><BrandLogo /></a><span>GOOD IDEAS DESERVE A GREAT HOME.</span><nav className="footer-legal" aria-label="Legal documents"><a href="/legal/privacy">Privacy policy</a><a href="/legal/refunds">Refund &amp; cancellation</a><a href="/legal/terms">Terms of service</a></nav><a href="#home" className="back-top">BACK TO TOP ↑</a><small>© {new Date().getFullYear()} New School Designs</small></footer>
    </main>
  );
};

export default Index;
