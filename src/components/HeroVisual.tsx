import { useState } from "react";
import heroImage from "@/assets/hero-workspace.jpg";
import "@/pages/hero-visual.css";

export function HeroVisual() {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className={`hero-art hero-art-full${hovered ? " is-revealed" : ""}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <img className="hero-full-image" src={heroImage} alt="A developer working at a computer in a creative studio" fetchPriority="high" />
      <div className="hero-overlay-copy" aria-hidden={!hovered}>
        <span className="hero-overlay-eyebrow">Website design &amp; custom apps · South Africa</span>
        <h1>Websites and apps<br /><span>built for</span> your business.</h1>
        <p>Custom small business websites, web and mobile apps, and reliable hosting and maintenance for businesses across South Africa.</p>
        <div className="hero-actions"><a className="button-primary" href="https://wa.me/27734219284" target="_blank" rel="noreferrer" tabIndex={hovered ? 0 : -1}>Book a free consultation <span aria-hidden="true">↗</span></a><a className="text-link" href="#packages" tabIndex={hovered ? 0 : -1}>Explore packages ↓</a></div>
      </div>
    </div>
  );
}
