import type { ComponentType, SVGProps } from 'react';
import { IconAudit, IconOverview, IconPositions, IconRules, IconSettings } from '@/components/ui/Icons';

export interface NavItem {
  href: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;
}

export const NAV_ITEMS: NavItem[] = [
  { href: '/app', label: 'Overview', icon: IconOverview },
  { href: '/app/positions', label: 'Positions', icon: IconPositions },
  { href: '/app/rules', label: 'Risk rules', icon: IconRules },
  { href: '/app/audit', label: 'Audit log', icon: IconAudit },
  { href: '/app/settings', label: 'Settings', icon: IconSettings },
];

export function isActive(pathname: string, href: string) {
  if (href === '/app') return pathname === '/app';
  return pathname === href || pathname.startsWith(`${href}/`);
}
