import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { LandingHero } from "@/components/landing/LandingHero";
import { LandingClients } from "@/components/landing/LandingClients";
import { LandingTransformation } from "@/components/landing/LandingTransformation";
import { LandingFeatures } from "@/components/landing/LandingFeatures";
import { LandingPricing } from "@/components/landing/LandingPricing";
import { LandingSegments } from "@/components/landing/LandingSegments";
import { LandingAffiliate } from "@/components/landing/LandingAffiliate";
import { LandingAbout } from "@/components/landing/LandingAbout";
import { LandingTestimonials } from "@/components/landing/LandingTestimonials";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { WhatsAppFab } from "@/components/WhatsAppFab";

export default function LandingPage() {
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.querySelector(hash);
      if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth" }), 100);
    }
  }, [hash]);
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
      <LandingAffiliate />
      <LandingTestimonials />
      <LandingAbout />
      <LandingFooter />
      <WhatsAppFab />
    </div>
  );
}
