import { redirect } from 'next/navigation';
import { listOffers, listProducts } from '@/lib/catalog';
import { getSettings } from '@/lib/order-service';
import { getSession, hasPermission } from '@/lib/auth';
import { calculateContribution } from '@/lib/pricing';
import { formatMoneySmart } from '@/lib/utils';
import { SmartBuySimulator } from '@/components/smartbuy-simulator';

export const metadata = { title: 'Pricing & SmartBuy — Admin' };
export const dynamic = 'force-dynamic';

export default async function AdminPricingPage() {
  const session = await getSession();
  if (!session || !hasPermission(session.role, 'pricing.manage')) redirect('/admin');

  const [settings, products, offers] = await Promise.all([
    getSettings(),
    listProducts({ includeInactive: true }),
    listOffers()
  ]);

  const variants = products.flatMap((p) =>
    p.variants.map((v) => ({
      id: v.id,
      label: v.label,
      productName: p.name,
      region: v.region,
      currency: v.currency,
      retailMinor: v.retailPriceMinor
    }))
  );

  const profitRows = products.flatMap((p) =>
    p.variants.map((v) => {
      const offer = offers
        .filter((o) => o.variantId === v.id && o.enabled)
        .sort((a, b) => a.costMinor - b.costMinor)[0];
      if (!offer) {
        return { key: `${p.id}-${v.id}`, productName: p.name, label: v.label, currency: v.currency, retailMinor: v.retailPriceMinor, offer: null as null, result: null as null, meetsMin: false };
      }
      const result = calculateContribution({
        retailMinor: v.retailPriceMinor,
        supplierCostMinor: offer.costMinor,
        paymentFeeBps: 250,
        paymentFeeFixedMinor: 25,
        fxFeeBps: 0,
        refundReserveBps: 200,
        otherCostMinor: 0
      });
      const meetsMin = result.marginBps >= settings.minProfitMarginPercent * 100;
      return { key: `${p.id}-${v.id}`, productName: p.name, label: v.label, currency: v.currency, retailMinor: v.retailPriceMinor, offer, result, meetsMin };
    })
  );

  return (
    <div>
      <h1 className="section-title text-3xl md:text-4xl text-slate-900">Pricing & SmartBuy</h1>
      <p className="text-slate-500 mt-2 mb-6">Profit intelligence and supplier selection. All figures are estimates in minor units (100 minor = 1 DZD).</p>

      <div className="glass rounded-2xl p-5 mb-6">
        <h2 className="font-semibold text-slate-900 text-lg mb-1">SmartBuy evaluation</h2>
        <p className="text-sm text-slate-500 mb-4">
          Ranks eligible offers by margin, reliability and speed — never lowest price alone. Current rule: min margin {settings.minProfitMarginPercent}%, max order {formatMoneySmart(settings.maxOrderAmountMinor, settings.defaultCurrency)}, auto-purchase {settings.emergencyStop ? 'blocked by emergency stop' : settings.autoPurchaseEnabled ? 'enabled' : 'disabled'}. No automated supplier adapter is connected in this deployment, so selected offers are fulfilled manually by an operator.
        </p>
        {variants.length === 0 ? (
          <p className="text-sm text-slate-500">No product variants found.</p>
        ) : (
          <SmartBuySimulator variants={variants} />
        )}
      </div>

      <div className="glass rounded-2xl overflow-x-auto">
        <div className="p-5 pb-0"><h2 className="font-semibold text-slate-900">Profit by variant (estimated)</h2></div>
        <table>
          <thead><tr><th>Product</th><th>Variant</th><th>Retail</th><th>Supplier cost</th><th>Fee + reserve</th><th>Est. contribution</th><th>Margin</th><th>Min margin</th></tr></thead>
          <tbody>
            {profitRows.map((r) => (
              <tr key={r.key}>
                <td className="text-slate-900 text-sm">{r.productName}</td>
                <td className="text-xs text-slate-600">{r.label}</td>
                <td>{formatMoneySmart(r.retailMinor, r.currency)}</td>
                {r.offer && r.result ? (
                  <>
                    <td>{formatMoneySmart(r.result.supplierCostMinor, r.currency)}</td>
                    <td>{formatMoneySmart(r.result.paymentFeeMinor + r.result.fxFeeMinor + r.result.refundReserveMinor, r.currency)}</td>
                    <td className={r.result.contributionMinor > 0 ? 'text-emerald-700 font-semibold' : 'text-red-600 font-semibold'}>{formatMoneySmart(r.result.contributionMinor, r.currency)}</td>
                    <td>{(r.result.marginBps / 100).toFixed(1)}%</td>
                    <td><span className="chip">{r.meetsMin ? 'Meets min' : 'Below min'}</span></td>
                  </>
                ) : (
                  <td colSpan={5} className="text-xs text-amber-700">No enabled supplier offer</td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500 mt-3">
        Estimated contribution uses the cheapest enabled supplier offer and assumed payment fee (2.5% + 25 minor) and 2% refund reserve. Realized profit is recorded on fulfilled transactions in the ledger.
      </p>
    </div>
  );
}
