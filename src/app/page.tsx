import CommuteCalculator from "@/components/CommuteCalculator";
import HeroSection from "@/components/HeroSection";
import ModelComparison from "@/components/ModelComparison";
import StudioStrip from "@/components/StudioStrip";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <ModelComparison />
      <CommuteCalculator />
      <StudioStrip />
    </>
  );
}
