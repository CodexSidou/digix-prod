import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getSession, hasPermission } from '@/lib/auth';
import { getOrderById } from '@/lib/order-service';
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from '@/lib/constants';
import { formatDateTime, formatMoneySmart } from '@/lib/utils';
import { DeliveryReveal } from '@/components/delivery-reveal';

export const dynamic = 'force-dynamic';

export default async function OrderDetailPage({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ payment?: string }>;
}) {
  const { id } = await params;
  const { payment } = await searchParams;
  const session = await getSession();
  if (!session) redirect(`/login?next=/account/orders/${id}`);

  const order = await getOrderById(id);
  if (!order) notFound();
  const isStaff = hasPermission(session.role, 'orders.view');
  if (order.userId !== session.uid && !isStaff) notFound();

  const revealsLeft = order.delivery ? Math.max(0, order.delivery.maxReveals - order.delivery.revealCount) : 0;
  const awaitingPayment = order.status === 'PENDING' || order.status === 'PAYMENT_PROCESSING';
  const paymentFailedBanner = payment === 'failed' && order.paymentStatus !== 'succeeded';
  const paymentSuccessBanner = payment === 'success' && order.paymentStatus !== 'succeeded';

  return (
    <div className="container-shell py-10">
      <Link href="/account/orders" className="text-sm text-[#A78BFA] hover:text-white">← Back to orders</Link>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mt-4 mb-8">
        <div>
          <p className="text-[#A78BFA] font-semibold text-sm uppercase tracking-wide">Order</p>
          <h1 className="section-title text-4xl text-white mt-2 font-mono">{order.reference}</h1>
          <p className="text-[#94A3B8] mt-2">Created {formatDateTime(order.createdAt)}</p>
        </div>
        <span className="chip text-sm !px-4 !py-2">{ORDER_STATUS_LABELS[order.status] ?? order.status}</span>
      </div>

      {order.paymentStatus === 'failed' && (
        <div className="mb-6 rounded-2xl border border-red-400/25 bg-red-400/5 p-4 text-sm text-red-100">
          Payment was not completed, so this order was cancelled. You can place a new order from the store whenever you
          are ready.
        </div>
      )}

      {paymentFailedBanner && order.paymentStatus !== 'failed' && (
        <div className="mb-6 rounded-2xl border border-amber-400/25 bg-amber-400/5 p-4 text-sm text-amber-100">
          Chargily Pay reported that the payment was not completed. We are waiting for the payment notification
          before updating this order — refresh this page in a moment.
        </div>
      )}

      {paymentSuccessBanner && (
        <div className="mb-6 rounded-2xl border border-[#22C55E]/25 bg-[#22C55E]/5 p-4 text-sm text-[#BBF7D0]">
          Thank you! We are confirming your payment with Chargily Pay. This page updates automatically once the
          confirmation arrives — refresh in a moment.
        </div>
      )}

      {awaitingPayment && order.paymentStatus !== 'failed' && !paymentFailedBanner && !paymentSuccessBanner && (
        <div className="mb-6 rounded-2xl border border-amber-400/25 bg-amber-400/5 p-4 text-sm text-amber-100">
          This order is waiting for payment confirmation. If you did not complete the Chargily Pay checkout, place a new
          order from the store.
        </div>
      )}

      {(order.status === 'MANUAL_REVIEW' || order.status === 'FULFILLMENT_PENDING') && order.paymentStatus === 'succeeded' && (
        <div className="mb-6 rounded-2xl border border-[#A78BFA]/25 bg-[#A78BFA]/5 p-4 text-sm text-[#E9DDFF]">
          Payment confirmed. Our team is preparing your order — your digital key will appear on this page as soon as it
          is ready.
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="glass rounded-2xl p-6">
            <h2 className="font-semibold text-white text-lg mb-4">Items</h2>
            <table>
              <thead><tr><th>Product</th><th>Region</th><th>Qty</th><th>Price</th></tr></thead>
              <tbody>
                {order.items.map((i) => (
                  <tr key={i.id}>
                    <td><div className="text-white font-medium">{i.productName}</div><div className="text-xs text-[#94A3B8]">{i.variantLabel}</div></td>
                    <td>{i.region}</td>
                    <td>{i.quantity}</td>
                    <td className="font-semibold">{formatMoneySmart(i.unitPriceMinor * i.quantity, i.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-4 flex justify-between font-bold text-white border-t border-white/10 pt-4">
              <span>Total</span><span>{formatMoneySmart(order.totalMinor, order.currency)}</span>
            </div>
          </div>

          {order.delivery && (
            <DeliveryReveal
              orderId={order.id}
              maskedPreview={order.delivery.maskedPreview}
              revealsLeft={revealsLeft}
              deliveredAt={order.delivery.deliveredAt}
            />
          )}

          <div className="glass rounded-2xl p-6">
            <h2 className="font-semibold text-white text-lg mb-4">Status history</h2>
            <ol className="space-y-3">
              {order.statusHistory.map((s, idx) => (
                <li key={idx} className="flex gap-3">
                  <span className="mt-1.5 h-2 w-2 rounded-full bg-[#A78BFA] shrink-0" />
                  <div>
                    <div className="text-sm text-white font-medium">{ORDER_STATUS_LABELS[s.status] ?? s.status}</div>
                    <div className="text-xs text-[#94A3B8]">{formatDateTime(s.at)} — {s.note}</div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <aside className="space-y-4 h-fit">
          <div className="glass rounded-2xl p-6 text-sm">
            <h2 className="font-semibold text-white text-lg mb-3">Order details</h2>
            <dl className="space-y-3">
              <div><dt className="text-[#94A3B8]">Payment provider</dt><dd className="text-white">Chargily Pay</dd></div>
              <div><dt className="text-[#94A3B8]">Payment status</dt><dd className="text-white">{PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus}</dd></div>
              <div><dt className="text-[#94A3B8]">Supplier transaction</dt><dd className="text-white font-mono text-xs">{order.supplierTransactionRef ?? 'Not yet purchased'}</dd></div>
              <div><dt className="text-[#94A3B8]">Order ID</dt><dd className="text-white font-mono text-xs break-all">{order.id}</dd></div>
            </dl>
          </div>
          <Link href={`/account/support?reference=${encodeURIComponent(order.reference)}`} className="btn-secondary w-full">Need help with this order?</Link>
        </aside>
      </div>
    </div>
  );
}
