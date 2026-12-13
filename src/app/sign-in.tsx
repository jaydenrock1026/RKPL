import { useState } from 'react';
import { Text, View } from 'react-native';
import { Link, router } from 'expo-router';
import { DEMO, supabase, supabaseConfigured } from '@/lib/supabase';
import { Logo } from '@/components/Logo';
import { Button, ErrorText, Field, Screen, styles } from '@/components/ui';
import { colors, fonts } from '@/lib/theme';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function demoEnter(role: 'coach' | 'athlete') {
    (supabase as unknown as { demo: { setUser: (r: string) => void } }).demo.setUser(role);
    router.replace('/');
  }

  async function submit() {
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) setError(error.message);
    else router.replace('/');
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ alignItems: 'center', marginTop: 48, marginBottom: 28 }}>
        <Logo size="lg" />
      </View>
      {!supabaseConfigured ? (
        <ErrorText>Supabase isn’t configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.</ErrorText>
      ) : null}
      {DEMO ? (
        <View style={{ gap: 10 }}>
          <Text style={[styles.body, { textAlign: 'center' }]}>Demo — pick a side:</Text>
          <Button title="Enter as coach" icon="clipboard-outline" onPress={() => demoEnter('coach')} />
          <Button title="Enter as athlete" icon="barbell-outline" variant="secondary" onPress={() => demoEnter('athlete')} />
        </View>
      ) : null}
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" placeholder="you@email.com" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" textContentType="password" placeholder="••••••••" />
      <ErrorText>{error}</ErrorText>
      <Button title="Sign in" onPress={submit} loading={busy} disabled={!email || !password} />
      <View style={{ alignItems: 'center', gap: 4, marginTop: 8 }}>
        <Text style={styles.body}>New here?</Text>
        <Link href="/sign-up" style={{ color: colors.blue, fontSize: 16, padding: 10, fontFamily: fonts.semibold }}>
          Create an account
        </Link>
      </View>
    </Screen>
  );
}
