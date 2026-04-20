import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  RefreshControl, TouchableOpacity, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import duration from 'dayjs/plugin/duration';
import { Colors, Spacing, Radii, Typography, Shadows } from '../theme/tokens';
import { sessionsApi, vehiclesApi } from '../api/client';

dayjs.extend(duration);

function formatDuration(entryTime) {
  const diff = dayjs().diff(dayjs(entryTime), 'second');
  const d = dayjs.duration(diff, 'seconds');
  const h = Math.floor(d.asHours());
  const m = d.minutes();
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${d.seconds()}s`;
}

export default function HomeScreen() {
  const [activeSession, setActiveSession] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [ending, setEnding] = useState(false);
  const [starting, setStarting] = useState(false);
  const [elapsed, setElapsed] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const [sessRes, vehRes] = await Promise.all([
        sessionsApi.getActive(),
        vehiclesApi.list(),
      ]);
      setActiveSession(sessRes.data.data[0] ?? null);
      setVehicles(vehRes.data.data ?? []);
    } catch { /* handled by interceptor */ }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { fetchData(); }, []);

  // Live elapsed timer
  useEffect(() => {
    if (!activeSession) return;
    const tick = () => setElapsed(formatDuration(activeSession.entryTime));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [activeSession]);

  const handleEndSession = async () => {
    Alert.alert('End Parking', 'Mark this session as completed?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'End Session', style: 'destructive', onPress: async () => {
          setEnding(true);
          try {
            await sessionsApi.end(activeSession.id);
            setActiveSession(null);
          } catch (err) {
            Alert.alert('Error', err.response?.data?.error ?? 'Could not end session');
          } finally { setEnding(false); }
        },
      },
    ]);
  };

  const handleStartSession = async (vehicleId) => {
    setStarting(true);
    try {
      const { data } = await sessionsApi.start(vehicleId);
      setActiveSession(data.data);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error ?? 'Could not start session');
    } finally { setStarting(false); }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} tintColor={Colors.primary} />}
      >
        <View style={styles.header}>
          <Text style={styles.greeting}>ParkFlow</Text>
          <Text style={styles.date}>{dayjs().format('ddd, D MMM YYYY')}</Text>
        </View>

        {/* Active session card */}
        {activeSession ? (
          <View style={[styles.activeCard, Shadows.card]}>
            <View style={styles.activeTop}>
              <View style={styles.badge}>
                <View style={styles.dot} />
                <Text style={styles.badgeText}>ACTIVE</Text>
              </View>
              <Text style={styles.elapsed}>{elapsed}</Text>
            </View>
            <Text style={styles.vehicleNum}>{activeSession.vehicleNumberMasked}</Text>
            {activeSession.ownerName && <Text style={styles.ownerName}>{activeSession.ownerName}</Text>}
            <Text style={styles.entryLabel}>
              Parked since  <Text style={styles.entryTime}>{dayjs(activeSession.entryTime).format('h:mm A')}</Text>
            </Text>
            <TouchableOpacity
              style={[styles.endBtn, ending && styles.btnDisabled]}
              onPress={handleEndSession}
              disabled={ending}
              activeOpacity={0.85}
            >
              {ending
                ? <ActivityIndicator color="#fff" />
                : <>
                    <Ionicons name="stop-circle" size={18} color="#fff" />
                    <Text style={styles.endBtnText}>End Parking Session</Text>
                  </>}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.noSession}>
            <Ionicons name="car-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.noSessionText}>No active parking session</Text>
          </View>
        )}

        {/* Start new session */}
        {!activeSession && vehicles.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Start Parking</Text>
            {vehicles.map((v) => (
              <TouchableOpacity
                key={v.id}
                style={[styles.vehicleRow, starting && styles.btnDisabled]}
                onPress={() => handleStartSession(v.id)}
                disabled={starting}
                activeOpacity={0.8}
              >
                <View style={styles.vehicleInfo}>
                  <Ionicons name="car" size={20} color={Colors.primary} />
                  <Text style={styles.vehicleRowNum}>{v.vehicleNumberMasked}</Text>
                  {v.ownerName && <Text style={styles.vehicleOwner}>{v.ownerName}</Text>}
                </View>
                <Ionicons name="play-circle" size={28} color={Colors.accent} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {!activeSession && vehicles.length === 0 && (
          <Text style={styles.hint}>Add a vehicle from the Vehicles tab to start parking.</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.bg },
  header: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.md, paddingBottom: Spacing.md },
  greeting: { fontSize: Typography.fontSize2xl, fontWeight: Typography.fontWeightBold, color: Colors.primary },
  date: { fontSize: Typography.fontSizeSm, color: Colors.textSecondary, marginTop: 2 },
  activeCard: { margin: Spacing.lg, backgroundColor: Colors.bgCard, borderRadius: Radii.xl, padding: Spacing.lg, borderWidth: 1, borderColor: Colors.primary + '40' },
  activeTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.md },
  badge: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.success + '20', paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radii.full, gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: Colors.success },
  badgeText: { color: Colors.success, fontSize: Typography.fontSizeXs, fontWeight: Typography.fontWeightBold, letterSpacing: 1 },
  elapsed: { fontSize: Typography.fontSizeLg, fontWeight: Typography.fontWeightBold, color: Colors.accent },
  vehicleNum: { fontSize: Typography.fontSize2xl, fontWeight: Typography.fontWeightBold, color: Colors.textPrimary, letterSpacing: 2, marginBottom: 4 },
  ownerName: { fontSize: Typography.fontSizeSm, color: Colors.textSecondary, marginBottom: Spacing.sm },
  entryLabel: { fontSize: Typography.fontSizeSm, color: Colors.textSecondary, marginBottom: Spacing.lg },
  entryTime: { color: Colors.textPrimary, fontWeight: Typography.fontWeightSemibold },
  endBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: Colors.danger, borderRadius: Radii.md, paddingVertical: 14 },
  endBtnText: { color: '#fff', fontSize: Typography.fontSizeMd, fontWeight: Typography.fontWeightSemibold },
  noSession: { margin: Spacing.lg, height: 160, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.bgCard, borderRadius: Radii.xl, borderWidth: 1, borderColor: Colors.border, gap: 12 },
  noSessionText: { color: Colors.textSecondary, fontSize: Typography.fontSizeMd },
  section: { paddingHorizontal: Spacing.lg, marginTop: Spacing.sm },
  sectionTitle: { fontSize: Typography.fontSizeLg, fontWeight: Typography.fontWeightBold, color: Colors.textPrimary, marginBottom: Spacing.md },
  vehicleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Colors.bgCard, borderRadius: Radii.lg, padding: Spacing.md, marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.border },
  vehicleInfo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  vehicleRowNum: { fontSize: Typography.fontSizeMd, fontWeight: Typography.fontWeightSemibold, color: Colors.textPrimary, letterSpacing: 1 },
  vehicleOwner: { fontSize: Typography.fontSizeXs, color: Colors.textSecondary },
  hint: { textAlign: 'center', color: Colors.textMuted, padding: Spacing.lg, fontSize: Typography.fontSizeSm },
  btnDisabled: { opacity: 0.6 },
});
