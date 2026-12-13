import { type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, fonts, radius } from '@/lib/theme';
import { addDays, prettyDate, today } from '@/lib/dates';

export type IconName = keyof typeof Ionicons.glyphMap;

export function Screen({
  children,
  refreshing,
  onRefresh,
  edges = ['top'],
  scroll = true,
}: {
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  edges?: ('top' | 'bottom')[];
  scroll?: boolean;
}) {
  const Outer = (Platform.OS === 'web' ? View : SafeAreaView) as typeof SafeAreaView;
  return (
    <Outer style={styles.screen} edges={edges}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.blue} /> : undefined
            }
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.content, { flex: 1 }]}>{children}</View>
        )}
      </KeyboardAvoidingView>
    </Outer>
  );
}

export function Header({ eyebrow, title, right }: { eyebrow?: string; title: string; right?: ReactNode }) {
  return (
    <View style={styles.header}>
      <View style={{ flex: 1 }}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.h1}>{title}</Text>
      </View>
      {right}
    </View>
  );
}

export function SectionTitle({ children, action }: { children: string; action?: ReactNode }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle}>{children.toUpperCase()}</Text>
      {action}
    </View>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: ViewStyle; onPress?: () => void }) {
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [styles.card, style, pressed && { opacity: 0.75 }]}
      >
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading,
  disabled,
  small,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  small?: boolean;
  style?: ViewStyle;
}) {
  const bg =
    variant === 'primary' ? colors.blue : variant === 'secondary' ? colors.surface2 : variant === 'danger' ? 'rgba(255,90,95,0.12)' : 'transparent';
  const fg = variant === 'primary' ? '#fff' : variant === 'danger' ? colors.red : variant === 'ghost' ? colors.blue : colors.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
        variant === 'secondary' && { borderWidth: 1, borderColor: colors.border },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={small ? 16 : 18} color={fg} /> : null}
          <Text style={[styles.buttonText, small && { fontSize: 14 }, { color: fg }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function IconButton({ icon, onPress, label, color = colors.text }: { icon: IconName; onPress: () => void; label: string; color?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={8} style={styles.iconBtn}>
      <Ionicons name={icon} size={20} color={color} />
    </Pressable>
  );
}

export function Field({ label, hint, containerStyle, ...props }: TextInputProps & { label: string; hint?: string; containerStyle?: ViewStyle }) {
  return (
    <View style={[{ gap: 6 }, containerStyle]}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.muted}
        accessibilityLabel={label}
        {...props}
        style={[styles.input, props.multiline && { minHeight: 88, textAlignVertical: 'top', paddingTop: 12 }, props.style]}
      />
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export function Chip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress?: () => void; icon?: IconName }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      style={[styles.chip, active && styles.chipActive]}
    >
      {icon ? <Ionicons name={icon} size={14} color={active ? '#fff' : colors.silver} /> : null}
      <Text style={[styles.chipText, active && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

export function Badge({ label, tone = 'blue' }: { label: string; tone?: 'blue' | 'green' | 'amber' | 'red' | 'gray' }) {
  const c = { blue: colors.blue, green: colors.green, amber: colors.amber, red: colors.red, gray: colors.muted }[tone];
  return (
    <View style={[styles.badge, { borderColor: c + '55', backgroundColor: c + '1F' }]}>
      <Text style={[styles.badgeText, { color: c }]}>{label}</Text>
    </View>
  );
}

export function Stat({ label, value, icon, tone }: { label: string; value: string | number; icon: IconName; tone?: string }) {
  return (
    <Card style={styles.stat}>
      <Ionicons name={icon} size={18} color={tone ?? colors.blue} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Card>
  );
}

export function Empty({ icon, title, body, action }: { icon: IconName; title: string; body?: string; action?: ReactNode }) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 28, gap: 8 }}>
      <Ionicons name={icon} size={28} color={colors.muted} />
      <Text style={styles.cardTitle}>{title}</Text>
      {body ? <Text style={[styles.body, { textAlign: 'center' }]}>{body}</Text> : null}
      {action}
    </Card>
  );
}

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: size * 0.36 }}>{initials || '?'}</Text>
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10 }, style]}>{children}</View>;
}

/** 1–10 tap scale. */
export function Scale({ label, value, onChange, lowLabel, highLabel }: { label: string; value: number | null; onChange: (n: number) => void; lowLabel?: string; highLabel?: string }) {
  return (
    <View style={{ gap: 8 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={styles.label}>{label}</Text>
        <Text style={[styles.label, { color: value ? colors.blue : colors.muted }]}>{value ?? '–'}/10</Text>
      </Row>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <Pressable
            key={n}
            onPress={() => onChange(n)}
            accessibilityRole="button"
            accessibilityLabel={`${label} ${n}`}
            accessibilityState={{ selected: value === n }}
            style={[styles.scaleCell, value != null && n <= value && { backgroundColor: n === value ? colors.blue : colors.blueSoft, borderColor: colors.blue }]}
          >
            <Text style={[styles.scaleText, value === n && { color: '#fff' }]}>{n}</Text>
          </Pressable>
        ))}
      </View>
      {lowLabel || highLabel ? (
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={styles.hint}>{lowLabel}</Text>
          <Text style={styles.hint}>{highLabel}</Text>
        </Row>
      ) : null}
    </View>
  );
}

/** Date picker that needs no native module: step by day, jump to today. */
export function DateStepper({ label, value, onChange }: { label: string; value: string; onChange: (d: string) => void }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <Row style={styles.stepper}>
        <IconButton icon="chevron-back" label="Previous day" onPress={() => onChange(addDays(value, -1))} />
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={styles.cardTitle}>{prettyDate(value)}</Text>
          <Text style={styles.hint}>{value}</Text>
        </View>
        <IconButton icon="chevron-forward" label="Next day" onPress={() => onChange(addDays(value, 1))} />
      </Row>
      <Row>
        <Chip label="Today" onPress={() => onChange(today())} />
        <Chip label="+7 days" onPress={() => onChange(addDays(value, 7))} />
        <Chip label="+30 days" onPress={() => onChange(addDays(value, 30))} />
      </Row>
    </View>
  );
}

export function Loading() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg, padding: 40 }}>
      <ActivityIndicator color={colors.blue} />
    </View>
  );
}

export function ErrorText({ children }: { children?: string | null }) {
  if (!children) return null;
  return <Text style={{ color: colors.red, fontFamily: fonts.medium }}>{children}</Text>;
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 48, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  eyebrow: { color: colors.blue, fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1.6, marginBottom: 4 },
  h1: { color: colors.text, fontFamily: fonts.black, fontSize: 28, letterSpacing: -0.5 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  sectionTitle: { color: colors.muted, fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1.4 },
  card: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 6 },
  cardTitle: { color: colors.text, fontFamily: fonts.semibold, fontSize: 16 },
  body: { color: colors.silver, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  small: { color: colors.muted, fontFamily: fonts.medium, fontSize: 12 },
  button: { minHeight: 48, borderRadius: radius.sm + 4, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  buttonSmall: { minHeight: 44, paddingHorizontal: 14 },
  buttonText: { fontFamily: fonts.semibold, fontSize: 16 },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22 },
  label: { color: colors.silver, fontFamily: fonts.semibold, fontSize: 13 },
  hint: { color: colors.muted, fontFamily: fonts.regular, fontSize: 12 },
  input: { backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm + 2, color: colors.text, fontFamily: fonts.regular, fontSize: 16, paddingHorizontal: 14, minHeight: 48 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, minHeight: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface2 },
  chipActive: { backgroundColor: colors.blue, borderColor: colors.blue },
  chipText: { color: colors.silver, fontFamily: fonts.semibold, fontSize: 14 },
  badge: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  badgeText: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.4 },
  stat: { flex: 1, gap: 4, padding: 14 },
  statValue: { color: colors.text, fontFamily: fonts.black, fontSize: 26 },
  statLabel: { color: colors.muted, fontFamily: fonts.medium, fontSize: 12 },
  avatar: { backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.blue + '66', alignItems: 'center', justifyContent: 'center' },
  scaleCell: { flex: 1, height: 44, borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' },
  scaleText: { color: colors.silver, fontFamily: fonts.semibold, fontSize: 13 },
  stepper: { backgroundColor: colors.surface2, borderRadius: radius.sm + 2, borderWidth: 1, borderColor: colors.border, paddingVertical: 4 },
});

export { Ionicons };
