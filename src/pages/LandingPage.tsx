import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { LandingHero } from "@/components/landing/LandingHero";
import { LandingClients } from "@/components/landing/LandingClients";
import { LandingTransformation } from "@/components/landing/LandingTransformation";
import { LandingFeatures } from "@/components/landing/LandingFeatures";
import { LandingPricing } from "@/components/landing/LandingPricing";
import { LandingSegments } from "@/components/landing/LandingSegments";
import { LandingTestimonials } from "@/components/landing/LandingTestimonials";
import { LandingAffiliate } from "@/components/landing/LandingAffiliate";
import { LandingCTA } from "@/components/landing/LandingCTA";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { WhatsAppFab } from "@/components/WhatsAppFab";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <LandingNavbar />
      <div className="h-16" /> {/* spacer for fixed navbar */}
      <LandingHero />
      <LandingClients />
      <LandingTransformation />
      <LandingFeatures />
      <LandingPricing />
      <LandingSegments />
      <LandingTestimonials />
      <LandingAffiliate />
      <LandingCTA />
      <LandingFooter />
      <WhatsAppFab />
    </div>
  );
}
