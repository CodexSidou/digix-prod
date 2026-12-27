import { redirect } from 'next/navigation';
import { getSession, hasPermission } from '@/lib/auth';
import { ADMIN_LINKS } from '@/lib/admin-links';
import { AdminNav } from '@/components/admin-nav';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect('/login');
  if (!hasPermission(session.role, 'orders.view')) redirect('/login');

  const allowed = ADMIN_LINKS.filter((link) => hasPermission(session.role, link.permission)).map(
    (link) => link.href
  );

  return (
    <div className="container-shell py-8">
      <div className="grid lg:grid-cols-[240px_1fr] gap-6">
        <AdminNav name={session.name} role={session.role} allowed={allowed} />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

