import { redirect } from 'next/navigation';
import { getSettings } from '@/lib/order-service';
import { getSession, hasPermission } from '@/lib/auth';
import { SettingsForm } from '@/components/settings-form';

export const metadata = { title: 'Automation settings — Admin' };
export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const session = await getSession();
  if (!session || !hasPermission(session.role, 'pricing.manage')) redirect('/admin');

  const settings = await getSettings();
  return (
    <div className="max-w-3xl">
      <h1 className="section-title text-3xl md:text-4xl text-slate-900">Automation settings</h1>
      <p className="text-slate-500 mt-2 mb-6">Controls for the SmartBuy engine, stored in Supabase system_settings. Changes are audited.</p>
      <div className="glass rounded-2xl p-6">
        <SettingsForm initial={settings} />
      </div>
      <p className="text-xs text-slate-500 mt-4">
        Safety: automatic purchasing is off by default. Emergency stop immediately holds paid orders for manual review. Automatic supplier purchasing also requires a live supplier adapter; none is configured in this deployment, so paid orders are always fulfilled manually by an operator.
      </p>
    </div>
  );
}
