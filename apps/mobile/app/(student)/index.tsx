import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { useMobileAuth } from '../../hooks/useAuth';

export default function MobileStudentHome() {
  const { profile, logout } = useMobileAuth();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Student Portal</Text>
        <Text style={styles.meta}>
          {profile?.fullName || 'Student'} · {profile?.collegeId?.toUpperCase() || 'SVCE'}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Assigned Bus & Live Tracking</Text>
        <Text style={styles.cardBody}>
          {profile?.assignedBusId
            ? `Assigned Bus: ${profile.assignedBusId}`
            : 'No bus assigned yet. Bus Directory and Live GPS Tracking connect in Stages 2–5.'}
        </Text>
      </View>

      <Pressable style={styles.logoutBtn} onPress={logout}>
        <Text style={styles.logoutText}>Sign Out</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 20 },
  header: { marginBottom: 20 },
  title: { fontSize: 24, fontWeight: '700', color: '#0B192C' },
  meta: { fontSize: 14, color: '#475569', marginTop: 4 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardTitle: { fontSize: 16, fontWeight: '600', color: '#0F172A', marginBottom: 6 },
  cardBody: { fontSize: 14, color: '#475569', lineHeight: 20 },
  logoutBtn: {
    marginTop: 24,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  logoutText: { color: '#0F172A', fontWeight: '600' },
});
