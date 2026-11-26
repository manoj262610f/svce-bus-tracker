import { useState } from 'react';
import { Link } from 'expo-router';
import { createUserWithEmailAndPassword, sendEmailVerification } from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { auth, db } from '../services/firebase';
import { DEFAULT_NOTIFICATION_PREFS, UserRole } from '@shared/index';

export default function MobileRegisterScreen() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [collegeId, setCollegeId] = useState('svce');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleRegister = async () => {
    setError(null);
    setInfo(null);
    if (!fullName.trim() || !email.trim() || password.length < 8) {
      setError('Provide your full name, valid email, and an 8+ character password.');
      return;
    }
    setSubmitting(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await sendEmailVerification(cred.user);
      if (cred.user.emailVerified) {
        await setDoc(doc(db, 'users', cred.user.uid), {
          uid: cred.user.uid,
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          collegeId: collegeId.trim().toLowerCase(),
          role: UserRole.STUDENT,
          status: 'active',
          requestedRole: UserRole.STUDENT,
          notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        setInfo('Account created. Check your inbox to verify your email before signing in.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.brand}>Create Student Account</Text>
        <Text style={styles.subtitle}>Sri Venkateshwara College of Engineering & Partner Campuses</Text>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {info ? <Text style={styles.info}>{info}</Text> : null}

        <TextInput style={styles.input} value={fullName} onChangeText={setFullName} placeholder="Full name" />
        <TextInput
          style={styles.input}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          placeholder="Email address"
        />
        <TextInput
          style={styles.input}
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
          placeholder="Phone number"
        />
        <TextInput
          style={styles.input}
          autoCapitalize="none"
          value={collegeId}
          onChangeText={setCollegeId}
          placeholder="College ID (e.g. svce)"
        />
        <TextInput
          style={styles.input}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          placeholder="Password (min 8 chars)"
        />

        <Pressable style={styles.button} onPress={handleRegister} disabled={submitting}>
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>Register</Text>
          )}
        </Pressable>

        <Link href="/login" style={styles.link}>
          Already have an account? Sign in
        </Link>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', justifyContent: 'center', padding: 20 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 24, borderWidth: 1, borderColor: '#E2E8F0' },
  brand: { fontSize: 20, fontWeight: '700', color: '#0B192C' },
  subtitle: { fontSize: 13, color: '#475569', marginTop: 4, marginBottom: 16 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    marginBottom: 12,
  },
  button: { backgroundColor: '#1D4ED8', borderRadius: 8, paddingVertical: 13, alignItems: 'center' },
  buttonText: { color: '#FFFFFF', fontWeight: '600', fontSize: 15 },
  link: { color: '#1D4ED8', textAlign: 'center', marginTop: 16, fontSize: 14, fontWeight: '500' },
  error: { color: '#DC2626', fontSize: 13, marginBottom: 10 },
  info: { color: '#16A34A', fontSize: 13, marginBottom: 10 },
});
