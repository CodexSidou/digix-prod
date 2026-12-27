import { redirect } from 'next/navigation';
import { getAuditLog } from '@/lib/order-service';
import { getSession, hasPermission } from '@/lib/auth';
import { formatDateTime } from '@/lib/utils';

export const metadata = { title: 'Audit logs — Admin' };
export const dynamic = 'force-dynamic';

export default async function AdminAuditPage() {
  const session = await getSession();
  if (!session || !hasPermission(session.role, 'audit.view')) redirect('/admin');

  const logs = await getAuditLog();
  return (
    <div>
      <h1 className="section-title text-3xl md:text-4xl text-slate-900">Audit logs</h1>
      <p className="text-slate-500 mt-2 mb-6">Persisted record of admin actions, delivery reveals, refunds, settings changes and payment events.</p>
      {logs.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center text-slate-500">
          No audit events yet. Events are recorded when settings change, payments are confirmed, keys are revealed, orders are fulfilled or refunds are processed.
        </div>
      ) : (
        <div className="glass rounded-2xl overflow-x-auto">
          <table>
            <thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Resource</th><th>Detail</th></tr></thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="text-xs text-slate-500">{formatDateTime(l.createdAt)}</td>
                  <td className="text-xs text-slate-700">{l.actorEmail || '—'}</td>
                  <td className="font-mono text-xs text-[#059669]">{l.action}</td>
                  <td className="font-mono text-[11px] text-slate-600 break-all">{l.resourceType}:{l.resourceId}</td>
                  <td className="text-xs text-slate-600 break-words max-w-md">{l.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
