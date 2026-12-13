import { useState } from 'react';
import { Text, View } from 'react-native';
import { Link, router } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { Logo } from '@/components/Logo';
import { Button, Card, ErrorText, Field, Screen, styles } from '@/components/ui';
import { colors, fonts } from '@/lib/theme';

export default function SignUp() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function submit() {
    setBusy(true);
    setError(null);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: name.trim() } },
    });
    setBusy(false);
    if (error)
      return setError(
        /database error|invite/i.test(error.message)
          ? 'This app is invite-only. Ask your coach to add your email first, then sign up with that exact email.'
          : error.message,
      );
    if (data.session) router.replace('/');
    else setSent(true); // email confirmation is on
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ alignItems: 'center', marginTop: 32, marginBottom: 20 }}>
        <Logo size="md" />
      </View>
      <Card>
        <Text style={styles.cardTitle}>How accounts work</Text>
        <Text style={styles.body}>
          RKPL is invite-only. Athletes: sign up with the exact email your coach added. Coaches: your email has to be on the coach list first.
        </Text>
      </Card>
      {sent ? (
        <Card style={{ borderColor: colors.blue }}>
          <Text style={styles.cardTitle}>Check your email</Text>
          <Text style={styles.body}>Confirm your address, then come back and sign in.</Text>
        </Card>
      ) : (
        <>
          <Field label="Full name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" placeholder="Jordan Torres" />
          <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" placeholder="you@email.com" />
          <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" textContentType="newPassword" placeholder="At least 8 characters" />
          <ErrorText>{error}</ErrorText>
          <Button title="Create account" onPress={submit} loading={busy} disabled={!name || !email || password.length < 8} />
        </>
      )}
      <View style={{ alignItems: 'center' }}>
        <Link href="/sign-in" style={{ color: colors.blue, fontSize: 16, padding: 10, fontFamily: fonts.semibold }}>
          I already have an account
        </Link>
      </View>
    </Screen>
  );
}
