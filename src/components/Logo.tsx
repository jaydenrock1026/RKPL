import { StyleSheet, Text, View, type TextStyle } from 'react-native';
import { colors, fonts } from '@/lib/theme';

/**
 * Puffy cereal-style RKPL wordmark: cream fill, electric-blue outline,
 * a deeper blue extrusion for depth and a soft gloss line.
 * Original lettering treatment — no mascots or third-party artwork.
 */
function PuffyText({ text, size, style }: { text: string; size: number; style?: TextStyle }) {
  const stroke = Math.max(1.5, size * 0.07);
  const depth = Math.max(2, size * 0.09);
  const base: TextStyle = { fontFamily: fonts.logo, fontSize: size, lineHeight: size * 1.15, letterSpacing: size * 0.02 };
  const offsets: [number, number][] = [];
  for (let a = 0; a < 16; a++) {
    const t = (a / 16) * Math.PI * 2;
    offsets.push([Math.cos(t) * stroke, Math.sin(t) * stroke]);
  }
  return (
    <View style={style}>
      {/* extrusion */}
      {[3, 2, 1].map((k) => (
        <Text
          key={`d${k}`}
          style={[base, styles.abs, { color: colors.blueDeep, transform: [{ translateY: (depth * k) / 3 + stroke }] }]}
        >
          {text}
        </Text>
      ))}
      {/* outline */}
      {offsets.map(([x, y], i) => (
        <Text key={i} style={[base, styles.abs, { color: colors.blue, transform: [{ translateX: x }, { translateY: y }] }]}>
          {text}
        </Text>
      ))}
      {/* fill */}
      <Text style={[base, { color: colors.cream }]}>{text}</Text>
      {/* gloss */}
      <Text
        style={[
          base,
          styles.abs,
          { color: 'rgba(255,255,255,0.9)', height: size * 0.42, overflow: 'hidden', transform: [{ translateY: -size * 0.02 }] },
        ]}
        numberOfLines={1}
      >
        {text}
      </Text>
    </View>
  );
}

export function Logo({ size = 'lg' }: { size?: 'sm' | 'md' | 'lg' }) {
  const big = size === 'lg' ? 64 : size === 'md' ? 40 : 24;
  return (
    <View style={styles.wrap} accessibilityRole="header" accessibilityLabel="RKPL, Rice Krispie Performance Lab">
      <PuffyText text="RKPL" size={big} />
      {size !== 'sm' && (
        <View style={{ alignItems: 'center', marginTop: big * 0.18 }}>
          <PuffyText text="RICE KRISPIE" size={big * 0.36} />
          <Text style={[styles.tag, { fontSize: big * 0.17, letterSpacing: big * 0.06, marginTop: big * 0.06 }]}>
            PERFORMANCE LAB
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  abs: { position: 'absolute', left: 0, top: 0 },
  tag: { color: colors.silver, fontFamily: fonts.bold },
});
