import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography } from '../theme/tokens';
import { useAuthStore } from '../store/authStore';

function MenuRow({ icon, label, onPress, danger = false }) {
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.75}>
      <View style={[styles.rowIcon, danger && styles.rowIconDanger]}>
        <Ionicons name={icon} size={18} color={danger ? Colors.danger : Colors.primary} />
      </View>
      <Text style={[styles.rowLabel, danger && styles.rowLabelDanger]}>{label}</Text>
      <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const { logout, isAuthenticated } = useAuthStore();
  const [loggingOut, setLoggingOut] = React.useState(false);

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout', style: 'destructive', onPress: async () => {
          setLoggingOut(true);
          await logout();
          // Navigation resets automatically via RootNavigator state
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <Text style={styles.title}>Profile</Text>

      <View style={styles.avatarWrap}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={36} color={Colors.primary} />
        </View>
        <Text style={styles.appName}>ParkFlow</Text>
        <Text style={styles.version}>v1.0.0</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>SECURITY</Text>
        <View style={styles.card}>
          <MenuRow icon="shield-checkmark-outline" label="Data is encrypted at rest" onPress={() => {}} />
          <View style={styles.divider} />
          <MenuRow icon="lock-closed-outline" label="JWT authentication active" onPress={() => {}} />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>ACCOUNT</Text>
        <View style={styles.card}>
          <MenuRow
            icon="log-out-outline"
            label={loggingOut ? 'Logging out…' : 'Log Out'}
            onPress={handleLogout}
            danger
          />
        </View>
      </View>

      <Text style={styles.footer}>
        All data encrypted · UTC timestamps · OWASP compliant
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  title: { fontSize: Typography.fontSizeXl, fontWeight: Typography.fontWeightBold, color: Colors.textPrimary, paddingHorizontal: Spacing.lg, paddingTop: Spacing.md },
  avatarWrap: { alignItems: 'center', paddingVertical: Spacing.xl },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.primary + '20', justifyContent: 'center', alignItems: 'center', marginBottom: Spacing.md, borderWidth: 2, borderColor: Colors.primary + '40' },
  appName: { fontSize: Typography.fontSizeXl, fontWeight: Typography.fontWeightBold, color: Colors.textPrimary },
  version: { fontSize: Typography.fontSizeSm, color: Colors.textMuted, marginTop: 2 },
  section: { paddingHorizontal: Spacing.lg, marginBottom: Spacing.lg },
  sectionLabel: { fontSize: Typography.fontSizeXs, color: Colors.textMuted, fontWeight: Typography.fontWeightSemibold, letterSpacing: 1.2, marginBottom: Spacing.sm },
  card: { backgroundColor: Colors.bgCard, borderRadius: Radii.lg, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', padding: Spacing.md, gap: 12 },
  rowIcon: { width: 34, height: 34, borderRadius: Radii.sm, backgroundColor: Colors.primary + '15', justifyContent: 'center', alignItems: 'center' },
  rowIconDanger: { backgroundColor: Colors.danger + '15' },
  rowLabel: { flex: 1, fontSize: Typography.fontSizeMd, color: Colors.textPrimary },
  rowLabelDanger: { color: Colors.danger },
  divider: { height: 1, backgroundColor: Colors.border, marginHorizontal: Spacing.md },
  footer: { textAlign: 'center', color: Colors.textMuted, fontSize: Typography.fontSizeXs, paddingHorizontal: Spacing.lg, marginTop: 'auto', paddingBottom: Spacing.lg, lineHeight: 18 },
});
