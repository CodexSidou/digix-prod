import Link from 'next/link';
import { LifeBuoy, Mail, BookOpen, ShieldAlert } from 'lucide-react';

export const metadata = { title: 'Support' };

export default function SupportPage() {
  return (
    <div className="container-shell py-10 max-w-4xl">
      <p className="text-[#059669] font-semibold text-sm uppercase tracking-wide">Help centre</p>
      <h1 className="section-title text-4xl md:text-5xl text-slate-900 mt-2">How can we help?</h1>
      <p className="text-slate-500 mt-3">Support for orders, region compatibility, delivery and refunds.</p>

      <div className="grid md:grid-cols-3 gap-4 mt-8">
        <Link href="/faq" className="glass rounded-2xl p-6 card-hover">
          <BookOpen className="text-[#059669] mb-4" size={22} />
          <h2 className="font-semibold text-slate-900">FAQ</h2>
          <p className="text-sm text-slate-500 mt-2">Answers on delivery, regions and refunds.</p>
        </Link>
        <Link href="/account/support" className="glass rounded-2xl p-6 card-hover">
          <LifeBuoy className="text-[#059669] mb-4" size={22} />
          <h2 className="font-semibold text-slate-900">Order support</h2>
          <p className="text-sm text-slate-500 mt-2">Signed-in customers can open a ticket and reference an order.</p>
        </Link>
        <Link href="/contact" className="glass rounded-2xl p-6 card-hover">
          <Mail className="text-[#059669] mb-4" size={22} />
          <h2 className="font-semibold text-slate-900">Contact us</h2>
          <p className="text-sm text-slate-500 mt-2">Reach the DIGIX team.</p>
        </Link>
      </div>

      <div className="glass rounded-2xl p-6 mt-8">
        <div className="flex items-center gap-2 text-[#059669]"><ShieldAlert size={18} /><h2 className="font-semibold text-slate-900">Before you buy</h2></div>
        <ul className="mt-3 text-sm text-slate-600 space-y-2 list-disc pl-5">
          <li>Check the product region label matches your platform account region.</li>
          <li>Confirm the platform (PC, Steam, Xbox, PlayStation) on the product page.</li>
          <li>Digital products delivered instantly may be non-refundable once revealed, where law allows.</li>
          <li>Payments are handled securely by Chargily Pay; DIGIX never stores card details.</li>
        </ul>
      </div>
    </div>
  );
}
