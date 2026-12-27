import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { getOrdersForUser } from '@/lib/order-service';
import { Library } from 'lucide-react';
import { formatDate } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Digital library' };

export default async function LibraryPage() {
  const session = await getSession();
  if (!session) redirect('/login?next=/account/library');
  const delivered = (await getOrdersForUser(session.uid)).filter((o) => o.delivery);

  return (
    <div className="container-shell py-10">
      <div className="flex items-center gap-3 mb-2">
        <Library className="text-[#A78BFA]" size={24} />
        <h1 className="section-title text-4xl text-white">Digital library</h1>
      </div>
      <p className="text-[#94A3B8] mb-8">Delivered products. Keys are revealed securely on the order page.</p>

      {delivered.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center">
          <p className="text-[#C7D2E1]">Your library is empty. Delivered products will appear here.</p>
          <Link href="/store" className="btn-primary mt-5">Browse store</Link>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {delivered.map((o) => (
            <div key={o.id} className="glass rounded-2xl p-5">
              <div className="chip mb-3">Delivered</div>
              {o.items.map((i) => (
                <div key={i.id} className="mb-3">
                  <h2 className="font-semibold text-white">{i.productName}</h2>
                  <p className="text-xs text-[#94A3B8] mt-1">{i.variantLabel} · {i.region}</p>
                </div>
              ))}
              <div className="flex items-center justify-between mt-4">
                <span className="text-xs text-[#94A3B8]">{o.delivery ? formatDate(o.delivery.deliveredAt) : ''}</span>
                <Link href={`/account/orders/${o.id}`} className="text-sm font-semibold text-[#A78BFA] hover:text-white">Reveal key →</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
