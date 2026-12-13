import { Redirect } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { Loading } from '@/components/ui';

export default function Index() {
  const { loading, session, profile } = useAuth();
  if (loading || (session && !profile)) return <Loading />;
  if (!session) return <Redirect href="/sign-in" />;
  return <Redirect href={profile?.role === 'athlete' ? '/athlete' : '/coach'} />;
}
