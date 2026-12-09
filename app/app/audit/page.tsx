import type { Metadata } from 'next';
import { AuditView } from '@/components/audit/AuditView';

export const metadata: Metadata = { title: 'Audit log' };

export default function AuditPage() {
  return <AuditView />;
}
