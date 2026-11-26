import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { useMobileAuth } from '../../hooks/useAuth';

export default function MobileDriverHome() {
  const { profile, logout } = useMobileAuth();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Driver Console</Text>
        <Text style={styles.meta}>
          {profile?.fullName || 'Driver'} · {profile?.collegeId?.toUpperCase() || 'SVCE'}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Trip & GPS Readiness</Text>
        <Text style={styles.cardBody}>
          {profile?.assignedBusId
            ? `Assigned Bus: ${profile.assignedBusId}. Foreground and background Expo Location trip controls activate in Stages 4–5.`
            : 'Awaiting bus & route assignment from your college transport administrator.'}
        </Text>
      </View>

      <Pressable style={styles.logoutBtn} onPress={logout}>
        <Text style={styles.logoutText}>Sign Out</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B192C', padding: 20 },
  header: { marginBottom: 20 },
  title: { fontSize: 24, fontWeight: '700', color: '#FFFFFF' },
  meta: { fontSize: 14, color: '#94A3B8', marginTop: 4 },
  card: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cardTitle: { fontSize: 16, fontWeight: '600', color: '#FFFFFF', marginBottom: 6 },
  cardBody: { fontSize: 14, color: '#CBD5E1', lineHeight: 20 },
  logoutBtn: {
    marginTop: 24,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#475569',
    alignItems: 'center',
  },
  logoutText: { color: '#F8FAFC', fontWeight: '600' },
});
