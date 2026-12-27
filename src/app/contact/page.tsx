import { getSupportEmail } from '@/lib/config';

export const metadata = { title: 'Contact' };

export default function ContactPage() {
  const supportEmail = getSupportEmail();
  return (
    <div className="container-shell py-10 max-w-xl">
      <h1 className="section-title text-4xl text-white">Contact</h1>
      <p className="text-[#94A3B8] mt-2 mb-8">Questions about products, orders or partnerships?</p>
      <div className="glass rounded-2xl p-6 space-y-4 text-sm text-[#B7C5D8] leading-7">
        {supportEmail ? (
          <p>Support: <a className="text-white hover:text-[#A78BFA]" href={`mailto:${supportEmail}`}>{supportEmail}</a></p>
        ) : (
          <p>Support: use the <a className="text-white hover:text-[#A78BFA]" href="/account/support">signed-in support page</a> to open a ticket. Set <code className="text-[#A78BFA]">NEXT_PUBLIC_SUPPORT_EMAIL</code> to publish a support email address.</p>
        )}
        <p>Location: Algeria — serving local and international customers</p>
        <p className="text-xs text-[#7f8ea3]">For order-specific issues, sign in and open a ticket from your account so we can locate your order by reference.</p>
      </div>
    </div>
  );
}
