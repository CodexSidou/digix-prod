import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { LoginForm } from '@/components/login-form';

export const metadata = { title: 'Sign in — DIGIX' };
export const dynamic = 'force-dynamic';

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const session = await getSession();
  const params = await searchParams;
  if (session) redirect(params.next && params.next.startsWith('/') && !params.next.startsWith('//') ? params.next : '/account');

  return (
    <div className="container-shell py-16 max-w-md">
      <LoginForm next={params.next} expired={params.error === 'link-expired'} />
    </div>
  );
}
