import { RoleTabs } from '@/components/layouts';

export default function CoachTabs() {
  return (
    <RoleTabs
      tabs={[
        { name: 'index', title: 'Home', icon: 'grid-outline' },
        { name: 'athletes', title: 'Athletes', icon: 'people-outline' },
        { name: 'plans', title: 'Plans', icon: 'clipboard-outline' },
        { name: 'calendar', title: 'Calendar', icon: 'trophy-outline' },
        { name: 'messages', title: 'Updates', icon: 'chatbubbles-outline' },
      ]}
    />
  );
}
