export const metadata = { title: 'Privacy policy' };

export default function PrivacyPage() {
  return (
    <div className="container-shell py-10 max-w-3xl">
      <h1 className="section-title text-4xl text-slate-900">Privacy policy</h1>
      <p className="text-xs text-slate-500 mt-2">Template text — have a qualified specialist review before commercial launch.</p>
      <div className="mt-6 space-y-5 text-sm text-slate-600 leading-7">
        <p><strong className="text-slate-900">1. Data we process.</strong> Account details (name, email), order information, support messages, and technical logs needed to operate and secure the service.</p>
        <p><strong className="text-slate-900">2. Payments.</strong> Payments are handled by Chargily Pay. DIGIX does not collect or store your card number. Payment status and references are stored to manage your order.</p>
        <p><strong className="text-slate-900">3. Purpose.</strong> To provide accounts, orders, delivery, support, fraud prevention and legal compliance.</p>
        <p><strong className="text-slate-900">4. Storage and security.</strong> Access is restricted by role. Delivery keys are encrypted at rest and encryption keys are kept server-side. Supabase Row Level Security protects customer data.</p>
        <p><strong className="text-slate-900">5. Sharing.</strong> We share only what is necessary with payment and authorized supplier providers to fulfil orders.</p>
        <p><strong className="text-slate-900">6. Your rights.</strong> You may request access, correction or deletion of your personal data where applicable by law. Contact us via the contact page.</p>
      </div>
    </div>
  );
}
