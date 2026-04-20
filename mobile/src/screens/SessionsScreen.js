import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import { Colors, Spacing, Radii, Typography } from '../theme/tokens';
import { sessionsApi } from '../api/client';

const STATUS_FILTERS = [
  { label: 'All', value: undefined },
  { label: 'Active', value: 'ACTIVE' },
  { label: 'Completed', value: 'COMPLETED' },
];

function formatDuration(seconds) {
  if (seconds == null) return '—';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function SessionCard({ session }) {
  const isActive = session.status === 'ACTIVE';
  return (
    <View style={[styles.card, isActive && styles.cardActive]}>
      <View style={styles.cardTop}>
        <Text style={styles.vehicleNum}>{session.vehicleNumberMasked}</Text>
        <View style={[styles.statusBadge, isActive ? styles.statusActive : styles.statusDone]}>
          <Text style={[styles.statusText, isActive ? styles.statusTextActive : styles.statusTextDone]}>
            {session.status}
          </Text>
        </View>
      </View>

      <View style={styles.row}>
        <View style={styles.timeBlock}>
          <Text style={styles.timeLabel}>Entry</Text>
          <Text style={styles.timeVal}>{dayjs(session.entryTime).format('D MMM, h:mm A')}</Text>
        </View>
        {session.exitTime && (
          <View style={styles.timeBlock}>
            <Text style={styles.timeLabel}>Exit</Text>
            <Text style={styles.timeVal}>{dayjs(session.exitTime).format('D MMM, h:mm A')}</Text>
          </View>
        )}
        <View style={styles.timeBlock}>
          <Text style={styles.timeLabel}>Duration</Text>
          <Text style={[styles.timeVal, isActive && { color: Colors.accent }]}>
            {isActive ? 'In progress' : formatDuration(session.durationSeconds)}
          </Text>
        </View>
      </View>
    </View>
  );
}

export default function SessionsScreen() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [filter, setFilter] = useState(undefined);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchSessions = useCallback(async (p = 1, f = filter, reset = false) => {
    if (p === 1) setLoading(true); else setLoadingMore(true);
    try {
      const { data } = await sessionsApi.getHistory(p, 20, f);
      const items = data.data ?? [];
      setSessions((prev) => (reset || p === 1) ? items : [...prev, ...items]);
      setTotalPages(data.meta?.totalPages ?? 1);
      setPage(p);
    } catch { }
    finally { setLoading(false); setLoadingMore(false); }
  }, [filter]);

  useEffect(() => { fetchSessions(1, filter, true); }, [filter]);

  const handleLoadMore = () => {
    if (page < totalPages && !loadingMore) fetchSessions(page + 1);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <Text style={styles.title}>Session History</Text>

      {/* Filter pills */}
      <View style={styles.pills}>
        {STATUS_FILTERS.map((f) => (
          <TouchableOpacity
            key={String(f.value)}
            style={[styles.pill, filter === f.value && styles.pillActive]}
            onPress={() => setFilter(f.value)}
          >
            <Text style={[styles.pillText, filter === f.value && styles.pillTextActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={sessions}
          keyExtractor={(i) => i.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => <SessionCard session={item} />}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.3}
          ListFooterComponent={loadingMore ? <ActivityIndicator color={Colors.primary} style={{ marginVertical: Spacing.md }} /> : null}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="time-outline" size={48} color={Colors.textMuted} />
              <Text style={styles.emptyText}>No sessions found</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  title: { fontSize: Typography.fontSizeXl, fontWeight: Typography.fontWeightBold, color: Colors.textPrimary, paddingHorizontal: Spacing.lg, paddingTop: Spacing.md, paddingBottom: Spacing.sm },
  pills: { flexDirection: 'row', gap: 8, paddingHorizontal: Spacing.lg, marginBottom: Spacing.md },
  pill: { paddingHorizontal: 16, paddingVertical: 7, borderRadius: Radii.full, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.bgCard },
  pillActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  pillText: { fontSize: Typography.fontSizeSm, color: Colors.textSecondary, fontWeight: Typography.fontWeightMedium },
  pillTextActive: { color: '#fff' },
  list: { padding: Spacing.lg, gap: 10 },
  card: { backgroundColor: Colors.bgCard, borderRadius: Radii.lg, padding: Spacing.md, borderWidth: 1, borderColor: Colors.border },
  cardActive: { borderColor: Colors.primary + '50' },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  vehicleNum: { fontSize: Typography.fontSizeMd, fontWeight: Typography.fontWeightBold, color: Colors.textPrimary, letterSpacing: 1.5 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: Radii.full },
  statusActive: { backgroundColor: Colors.success + '20' },
  statusDone: { backgroundColor: Colors.bgElevated },
  statusText: { fontSize: Typography.fontSizeXs, fontWeight: Typography.fontWeightBold, letterSpacing: 0.5 },
  statusTextActive: { color: Colors.success },
  statusTextDone: { color: Colors.textSecondary },
  row: { flexDirection: 'row', gap: Spacing.md, flexWrap: 'wrap' },
  timeBlock: { flex: 1, minWidth: 100 },
  timeLabel: { fontSize: Typography.fontSizeXs, color: Colors.textMuted, marginBottom: 2, textTransform: 'uppercase', letterSpacing: 0.5 },
  timeVal: { fontSize: Typography.fontSizeSm, color: Colors.textPrimary, fontWeight: Typography.fontWeightMedium },
  empty: { alignItems: 'center', paddingTop: 80, gap: 8 },
  emptyText: { fontSize: Typography.fontSizeMd, color: Colors.textSecondary },
});
