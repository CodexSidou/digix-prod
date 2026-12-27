export const metadata = { title: 'Refund policy' };

export default function RefundPolicyPage() {
  return (
    <div className="container-shell py-10 max-w-3xl">
      <h1 className="section-title text-4xl text-slate-900">Refund policy</h1>
      <p className="text-xs text-slate-500 mt-2">Template text — confirm against local consumer law before commercial launch.</p>
      <div className="mt-6 space-y-5 text-sm text-slate-600 leading-7">
        <p><strong className="text-slate-900">Before delivery.</strong> If an order cannot be fulfilled (supplier out of stock, payment issue), we cancel the order and refund the payment.</p>
        <p><strong className="text-slate-900">Failed fulfillment.</strong> If payment succeeded but fulfillment failed, the order is held for review and may be refunded or fulfilled after reconciliation.</p>
        <p><strong className="text-slate-900">After reveal.</strong> Once a digital key has been revealed to the customer, refunds may be limited where the law permits, except where the key is invalid or materially not as described.</p>
        <p><strong className="text-slate-900">Wrong region.</strong> Region compatibility is shown clearly on each product. Refunds for region mistakes on unrevealed keys are considered case-by-case; revealed keys may be declined where law allows.</p>
        <p><strong className="text-slate-900">How to request.</strong> Contact support with your order reference from your account. Authorized staff review and record each refund decision in the financial ledger. Approved refunds must be paid back to the customer through the Chargily Pay merchant dashboard.</p>
      </div>
    </div>
  );
}
