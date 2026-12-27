export const metadata = { title: 'Terms & conditions' };

export default function TermsPage() {
  return (
    <div className="container-shell py-10 max-w-3xl prose-invert">
      <h1 className="section-title text-4xl text-white">Terms & conditions</h1>
      <p className="text-xs text-[#7f8ea3] mt-2">Template text — have a qualified lawyer review before commercial launch.</p>
      <div className="mt-6 space-y-5 text-sm text-[#B7C5D8] leading-7">
        <p><strong className="text-white">1. About DIGIX.</strong> DIGIX sells digital gaming products including PC game activation keys, gift cards and authorized top-ups. Product availability and regions are shown on each listing.</p>
        <p><strong className="text-white">2. Accounts.</strong> You are responsible for keeping your credentials secure and for activity under your account. Provide accurate information.</p>
        <p><strong className="text-white">3. Region and compatibility.</strong> You must verify the product region and platform compatibility before purchase. Activation requirements are shown on product pages.</p>
        <p><strong className="text-white">4. Order acceptance.</strong> Orders are subject to payment verification, supplier availability and fraud checks. We may hold, cancel or refund an order where fulfillment is not possible.</p>
        <p><strong className="text-white">5. Delivery.</strong> Digital delivery is made through your account after payment confirmation. Keys are revealed to you only; you must not share or resell them unlawfully.</p>
        <p><strong className="text-white">6. Payments.</strong> Payments are processed by Chargily Pay. DIGIX does not store your card details.</p>
        <p><strong className="text-white">7. Refunds.</strong> Refund eligibility is governed by the refund policy and applicable consumer law.</p>
        <p><strong className="text-white">8. Liability.</strong> Nothing in these terms excludes liability that cannot be excluded by law.</p>
      </div>
    </div>
  );
}
