import {
  ArchitectureTeaser,
  Capabilities,
  Compare,
  Facts,
  Faq,
  FinalCta,
  Hero,
  HowItWorks,
  Marquee,
  RulesHighlight,
  Statement,
} from '@/components/home/HomeSections';

export default function HomePage() {
  return (
    <main>
      <Hero />
      <Marquee />
      <Statement />
      <Facts />
      <Compare />
      <Capabilities />
      <HowItWorks />
      <ArchitectureTeaser />
      <RulesHighlight />
      <Faq />
      <FinalCta />
    </main>
  );
}
