import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { LandingHero } from "@/components/landing/LandingHero";
import { LandingAdvantages } from "@/components/landing/LandingAdvantages";
import { LandingCTA } from "@/components/landing/LandingCTA";
import { LandingFooter } from "@/components/landing/LandingFooter";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[hsl(220,70%,12%)] text-white overflow-hidden">
      <LandingNavbar />
      <LandingHero />
      <LandingAdvantages />
      <LandingCTA />
      <LandingFooter />
    </div>
  );
}
