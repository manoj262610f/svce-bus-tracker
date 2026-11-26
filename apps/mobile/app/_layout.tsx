import { Stack, useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { MobileAuthProvider, useMobileAuth } from '../hooks/useAuth';
import { UserRole } from '@shared/index';

function RootNavigator() {
  const { user, profile, loading } = useMobileAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    const inAuthGroup = segments[0] === 'login' || segments[0] === 'register';

    if (!user) {
      if (!inAuthGroup) router.replace('/login');
      return;
    }

    if (profile?.role === UserRole.DRIVER && segments[0] !== '(driver)') {
      router.replace('/(driver)');
    } else if (profile && profile.role !== UserRole.DRIVER && segments[0] !== '(student)') {
      router.replace('/(student)');
    }
  }, [user, profile, loading, segments, router]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0B192C' }}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}

export default function RootLayout() {
  return (
    <MobileAuthProvider>
      <RootNavigator />
    </MobileAuthProvider>
  );
}
