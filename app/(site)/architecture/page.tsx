import type { Metadata } from 'next';
import {
  ArchitectureHero,
  ConnectorsSection,
  CoreSection,
  DataLayerSection,
  ExecutionPath,
  Guarantees,
} from '@/components/architecture/ArchitectureSections';

export const metadata: Metadata = {
  title: 'Architecture',
  description:
    'How Atrium separates a chain-agnostic core agent and risk engine from the connectors that read and trade each chain.',
};

export default function ArchitecturePage() {
  return (
    <main>
      <ArchitectureHero />
      <CoreSection />
      <DataLayerSection />
      <ConnectorsSection />
      <ExecutionPath />
      <Guarantees />
    </main>
  );
}
