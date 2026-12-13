import { createElement, useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { colors, fonts } from '@/lib/theme';
import { Logo } from './Logo';
import { Chip, Row } from './ui';

const W = 390;
const H = 844;

/** Web-only preview page: the real app running twice, as coach and as athlete, in phone frames. */
export function DemoShowcase() {
  const { width, height } = useWindowDimensions();
  const [one, setOne] = useState<'coach' | 'athlete'>('coach');
  const both = width >= 2 * W * 0.62 + 120;
  const scale = Math.min(1, (height - 150) / (H + 24), both ? (width - 100) / (2 * (W + 24)) : (width - 32) / (W + 24));
  const s = Math.max(0.5, scale);
  const base = typeof location !== 'undefined' ? location.pathname : '/';

  const Phone = ({ role, label }: { role: 'coach' | 'athlete'; label: string }) => (
    <View style={{ alignItems: 'center', gap: 12 }}>
      <Text style={{ color: colors.silver, fontFamily: fonts.bold, fontSize: 13, letterSpacing: 2 }}>{label}</Text>
      <View style={{ width: (W + 24) * s, height: (H + 24) * s }}>
        <View
          style={{
            width: W + 24, height: H + 24, padding: 12, borderRadius: 60, backgroundColor: '#1A1A1D',
            borderWidth: 1, borderColor: '#34343A', transform: [{ scale: s }], transformOrigin: 'top left',
            shadowColor: colors.blue, shadowOpacity: 0.18, shadowRadius: 40,
          } as never}
        >
          <View style={{ flex: 1, borderRadius: 48, overflow: 'hidden', backgroundColor: colors.bg }}>
            {createElement('iframe', {
              src: `${base}?demo=${role}`,
              title: label,
              style: { width: W, height: H, border: 0, display: 'block', background: colors.bg },
            })}
          </View>
        </View>
      </View>
    </View>
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ alignItems: 'center', paddingVertical: 24, gap: 18 }}>
      <Logo size={both ? "md" : "sm"} />
      <Text style={{ color: colors.muted, fontFamily: fonts.medium, fontSize: 13 }}>Live preview with sample data — tap around, nothing is saved.</Text>
      {both ? (
        <Row style={{ gap: 48, alignItems: 'flex-start' }}>
          <Phone role="coach" label="COACH APP" />
          <Phone role="athlete" label="ATHLETE APP" />
        </Row>
      ) : (
        <>
          <Row>
            <Chip label="Coach app" active={one === 'coach'} onPress={() => setOne('coach')} />
            <Chip label="Athlete app" active={one === 'athlete'} onPress={() => setOne('athlete')} />
          </Row>
          <Phone key={one} role={one} label={one === 'coach' ? 'COACH APP' : 'ATHLETE APP'} />
        </>
      )}
    </ScrollView>
  );
}
