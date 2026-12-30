import heroImage from "@/assets/hero-workspace.jpg";
import "@/pages/hero-visual.css";

export function HeroVisual() {
  return <div className="hero-art hero-art-full" aria-label="A developer working at a computer"><img className="hero-full-image" src={heroImage} alt="A developer working at a computer in a creative studio" fetchPriority="high" /></div>;
}
