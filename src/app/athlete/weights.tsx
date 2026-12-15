import { Stack } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { Loading, Screen } from '@/components/ui';
import { WeightCalendar } from '@/components/WeightCalendar';

export default function WeightHistory() {
  const { athlete } = useAuth();
  if (!athlete) return <Loading />;
  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ title: 'Weight history' }} />
      <WeightCalendar athleteId={athlete.id} />
    </Screen>
  );
}
