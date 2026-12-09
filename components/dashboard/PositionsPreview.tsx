'use client';

import Link from 'next/link';
import { PositionsTable } from '@/components/positions/PositionsTable';
import { Panel } from '@/components/ui/Panel';
import { useAtriumStore } from '@/store/useAtriumStore';

export function PositionsPreview() {
  const positions = useAtriumStore((s) => s.positions);
  const chains = new Set(positions.map((p) => p.chain)).size;
  return (
    <Panel
      title="Positions"
      description={positions.length ? `${positions.length} positions across ${chains} chains, showing the six that need the most attention.` : 'Unified across every connected chain.'}
      actions={
        <Link href="/app/positions" className="tap relative rounded-md px-2 py-1 text-[13px] text-muted transition-colors hover:text-ink">
          View all positions
        </Link>
      }
    >
      <PositionsTable positions={positions} compact limit={6} />

    </Panel>
  );
}
