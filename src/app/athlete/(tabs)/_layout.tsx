import { useEffect, useState } from 'react';
import { AppState, DeviceEventEmitter } from 'react-native';
import * as Notifications from 'expo-notifications';
import { RoleTabs } from '@/components/layouts';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';

export default function AthleteTabs() {
  const { athlete } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!athlete) return;
    const load = async () => {
      const { count } = await supabase
        .from('message_recipients')
        .select('message_id', { count: 'exact', head: true })
        .eq('athlete_id', athlete.id)
        .is('read_at', null);
      setUnread(count ?? 0);
    };
    load();
    const t = setInterval(load, 30000);
    const s = AppState.addEventListener('change', (st) => st === 'active' && load());
    const n = Notifications.addNotificationReceivedListener(() => load());
    const e = DeviceEventEmitter.addListener('rkpl:inbox-changed', load);
    return () => {
      clearInterval(t);
      s.remove();
      n.remove();
      e.remove();
    };
  }, [athlete]);

  return (
    <RoleTabs
      tabs={[
        { name: 'index', title: 'Today', icon: 'flash-outline' },
        { name: 'plans', title: 'Plans', icon: 'clipboard-outline' },
        { name: 'checkin', title: 'Weigh-in', icon: 'scale-outline' },
        { name: 'calendar', title: 'Calendar', icon: 'trophy-outline' },
        { name: 'inbox', title: 'Inbox', icon: 'mail-outline', badge: unread },
      ]}
    />
  );
}
