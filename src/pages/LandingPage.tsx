import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { LandingHero } from "@/components/landing/LandingHero";
import { LandingTransformation } from "@/components/landing/LandingTransformation";
import { LandingFeatures } from "@/components/landing/LandingFeatures";
import { LandingSegments } from "@/components/landing/LandingSegments";
import { LandingTestimonials } from "@/components/landing/LandingTestimonials";
import { LandingCTA } from "@/components/landing/LandingCTA";
import { LandingFooter } from "@/components/landing/LandingFooter";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <LandingNavbar />
      <LandingHero />
      <LandingTransformation />
      <LandingFeatures />
      <LandingSegments />
      <LandingTestimonials />
      <LandingCTA />
      <LandingFooter />
    </div>
  );
}
