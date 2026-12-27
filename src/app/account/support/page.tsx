import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { getOrdersForUser } from '@/lib/order-service';
import { listTicketsForUser } from '@/lib/support';
import { SUPPORT_TICKET_STATUS_LABELS } from '@/lib/constants';
import { getSupportEmail } from '@/lib/config';
import { formatDateTime } from '@/lib/utils';
import { SupportForm } from '@/components/support-form';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Support' };

export default async function AccountSupportPage({
  searchParams
}: {
  searchParams: Promise<{ reference?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect('/login?next=/account/support');
  const { reference } = await searchParams;

  const [orders, tickets] = await Promise.all([
    getOrdersForUser(session.uid),
    listTicketsForUser(session.uid)
  ]);
  const recent = orders.slice(0, 5);
  const referenceByOrderId = new Map(orders.map((o) => [o.id, o.reference]));
  const supportEmail = getSupportEmail();

  return (
    <div className="container-shell py-10 max-w-3xl">
      <h1 className="section-title text-4xl text-slate-900">Support</h1>
      <p className="text-slate-500 mt-2 mb-8">Need help with an order? Send us a ticket and include the order reference when relevant.</p>

      <SupportForm
        orders={recent.map((o) => ({ id: o.id, reference: o.reference }))}
        defaultReference={typeof reference === 'string' ? reference : ''}
      />

      <div className="glass rounded-2xl p-6 mt-4">
        <h2 className="font-semibold text-slate-900 text-lg">Your tickets</h2>
        {tickets.length === 0 ? (
          <p className="text-sm text-slate-500 mt-3">You have not opened any tickets yet.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {tickets.map((ticket) => (
              <li key={ticket.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-slate-900">{ticket.subject}</span>
                  <span className="chip">{SUPPORT_TICKET_STATUS_LABELS[ticket.status] ?? ticket.status}</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {formatDateTime(ticket.createdAt)}
                  {ticket.orderId && referenceByOrderId.get(ticket.orderId)
                    ? ` · Order ${referenceByOrderId.get(ticket.orderId)}`
                    : ''}
                </p>
                <p className="text-sm text-slate-600 mt-2 whitespace-pre-wrap">{ticket.message}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="glass rounded-2xl p-6 mt-4 text-sm text-slate-600 leading-7">
        <h2 className="font-semibold text-slate-900 text-lg mb-2">Other help</h2>
        {supportEmail ? (
          <p>Email: <a className="text-[#059669] hover:text-slate-900" href={`mailto:${supportEmail}`}>{supportEmail}</a></p>
        ) : (
          <p>Email support is not published in this deployment; use the ticket form above.</p>
        )}
        <p>Public help centre and FAQ: <Link href="/support" className="text-[#059669] hover:text-slate-900">/support</Link></p>
      </div>
    </div>
  );
}
