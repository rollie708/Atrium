'use client';

import { motion, type Variants } from 'framer-motion';
import { PageHeader } from '@/components/shared/PageHeader';
import { ease, staggerContainer } from '@/lib/motion';
import { AuditPreview } from './AuditPreview';
import { EquityChart } from './EquityChart';
import { ExecutionPanel } from './ExecutionPanel';
import { MarketStrip } from './MarketStrip';
import { PortfolioSummary } from './PortfolioSummary';
import { PositionsPreview } from './PositionsPreview';
import { RiskAlerts } from './RiskAlerts';

const panel: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease } },
};

/*
 * Terminal layout (lg and up, 12 columns):
 *   metrics                          (12)
 *   equity chart (8)  | suggestions (4, scrolls inside, height set by the chart)
 *   markets                          (12)
 *   positions                        (12)
 *   execution (5)     | recent decisions (7)
 * On phones the panels stack with suggestions directly under the metrics, since they need action.
 */
export function DashboardView() {
  return (
    <>
      <PageHeader title="Overview" live />
      <motion.div
        variants={staggerContainer(0.07, 0.05)}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 gap-4 lg:grid-cols-12"
      >
        <motion.div variants={panel} className="lg:col-span-12">
          <PortfolioSummary />
        </motion.div>
        <motion.div variants={panel} className="order-3 lg:order-none lg:col-span-8">
          <EquityChart className="h-full" />
        </motion.div>
        <motion.div variants={panel} className="order-2 min-w-0 lg:relative lg:order-none lg:col-span-4">
          <RiskAlerts
            className="lg:absolute lg:inset-0 lg:flex lg:flex-col"
            bodyClassName="lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain lg:[mask-image:linear-gradient(to_bottom,#000_calc(100%-28px),transparent)]"
          />
        </motion.div>
        <motion.div variants={panel} className="order-4 lg:order-none lg:col-span-12">
          <MarketStrip />
        </motion.div>
        <motion.div variants={panel} className="order-5 min-w-0 lg:order-none lg:col-span-12">
          <PositionsPreview />
        </motion.div>
        <motion.div variants={panel} className="order-6 min-w-0 lg:order-none lg:col-span-5">
          <ExecutionPanel className="h-full" />
        </motion.div>
        <motion.div variants={panel} className="order-7 min-w-0 lg:order-none lg:col-span-7">
          <AuditPreview className="h-full" />
        </motion.div>
      </motion.div>
    </>
  );
}
