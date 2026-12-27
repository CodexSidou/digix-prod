import { getSupportEmail } from '@/lib/config';

export const metadata = { title: 'Contact' };

export default function ContactPage() {
  const supportEmail = getSupportEmail();
  return (
    <div className="container-shell py-10 max-w-xl">
      <h1 className="section-title text-4xl text-slate-900">Contact</h1>
      <p className="text-slate-500 mt-2 mb-8">Questions about products, orders or partnerships?</p>
      <div className="glass rounded-2xl p-6 space-y-4 text-sm text-slate-600 leading-7">
        {supportEmail ? (
          <p>Support: <a className="text-slate-900 hover:text-[#059669]" href={`mailto:${supportEmail}`}>{supportEmail}</a></p>
        ) : (
          <p>Support: use the <a className="text-slate-900 hover:text-[#059669]" href="/account/support">signed-in support page</a> to open a ticket. Set <code className="text-[#059669]">NEXT_PUBLIC_SUPPORT_EMAIL</code> to publish a support email address.</p>
        )}
        <p>Location: Algeria — serving local and international customers</p>
        <p className="text-xs text-slate-500">For order-specific issues, sign in and open a ticket from your account so we can locate your order by reference.</p>
      </div>
    </div>
  );
}
