import { useEffect, useRef, useState } from "react";
import heroImage from "@/assets/hero-workspace.jpg";
import "@/pages/hero-visual.css";

export function HeroVisual() {
  const [revealed, setRevealed] = useState(false);
  const heroRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const revealWhileScrollingOverHero = (event: WheelEvent) => {
      if (heroRef.current?.contains(event.target as Node)) setRevealed(true);
    };
    window.addEventListener("wheel", revealWhileScrollingOverHero, { passive: true });
    return () => window.removeEventListener("wheel", revealWhileScrollingOverHero);
  }, []);

  return (
    <div
      ref={heroRef}
      className={`hero-art hero-art-full${revealed ? " is-revealed" : ""}`}
      onMouseEnter={() => setRevealed(true)}
    >
      <img className="hero-full-image" src={heroImage} alt="A developer working at a computer in a creative studio" fetchPriority="high" />
      <div className="hero-overlay-copy" aria-hidden={!revealed}>
        <span className="hero-overlay-eyebrow">Website design &amp; custom apps · South Africa</span>
        <h1>Websites and apps<br /><span>built for</span> your business.</h1>
        <p>Custom small business websites, web and mobile apps, and reliable hosting and maintenance for businesses across South Africa.</p>
        <div className="hero-actions"><a className="button-primary" href="https://wa.me/27734219284" target="_blank" rel="noreferrer" tabIndex={revealed ? 0 : -1}>Book a free consultation <span aria-hidden="true">↗</span></a><a className="text-link" href="#packages" tabIndex={revealed ? 0 : -1}>Explore packages ↓</a></div>
      </div>
    </div>
  );
}
