import type { Metadata } from 'next';
import { AdminProviders } from '@/components/admin/Providers';

export const metadata: Metadata = { title: { default: 'Admin', template: '%s · Huez Admin' }, robots: { index: false, follow: false } };

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-scope min-h-screen">
      <AdminProviders>{children}</AdminProviders>
    </div>
  );
}
