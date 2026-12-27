import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { RegisterForm } from '@/components/register-form';

export const metadata = { title: 'Create account — DIGIX' };
export const dynamic = 'force-dynamic';

export default async function RegisterPage({
  searchParams
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await getSession();
  const params = await searchParams;
  if (session) redirect('/account');
  return (
    <div className="container-shell py-16 max-w-md">
      <RegisterForm next={params.next} />
    </div>
  );
}
