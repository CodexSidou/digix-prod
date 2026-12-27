export const metadata = { title: 'FAQ' };

const faqs = [
  { q: 'How are digital products delivered?', a: 'Eligible products are delivered to your DIGIX account after payment is confirmed. You can reveal the activation key securely from your order page. Reveals are limited and recorded for security.' },
  { q: 'Why does region matter?', a: 'Game keys, gift cards and top-ups are often region-locked. Each product lists its supported region. Buying the wrong region can make the product unusable on your account.' },
  { q: 'When is my order fulfilled?', a: 'After Chargily Pay confirms the payment, DIGIX checks available supplier offers. Manual fulfillment by an operator is currently used: the operator records the key and you see it in your library once it is ready.' },
  { q: 'Can I get a refund?', a: 'See the refund policy. Failed deliveries or unrevealed keys may be eligible depending on the case. Refunds are reviewed by staff and any payment return is processed through the Chargily Pay merchant dashboard.' },
  { q: 'What payment methods are supported?', a: 'Payments are processed by Chargily Pay (DZD), using the methods configured in the store\'s Chargily Pay account (for example CIB or EDAHABIA).' },
  { q: 'Which currency do you use?', a: 'DIGIX prices and payments are in Algerian dinar (DZD).' }
];

export default function FaqPage() {
  return (
    <div className="container-shell py-10 max-w-3xl">
      <h1 className="section-title text-4xl text-slate-900">Frequently asked questions</h1>
      <div className="mt-8 space-y-4">
        {faqs.map((f) => (
          <details key={f.q} className="glass rounded-2xl p-5">
            <summary className="font-semibold text-slate-900 cursor-pointer">{f.q}</summary>
            <p className="text-sm text-slate-600 mt-3 leading-7">{f.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
