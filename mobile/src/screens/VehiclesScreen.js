import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TextInput,
  TouchableOpacity, Alert, ActivityIndicator, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Colors, Spacing, Radii, Typography } from '../theme/tokens';
import { vehiclesApi } from '../api/client';

const schema = z.object({
  vehicleNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}[0-9]{2}[A-Z]{1,3}[0-9]{4}$/, 'e.g. MH12AB1234'),
  ownerName: z.string().trim().max(100).optional(),
});

function VehicleCard({ vehicle, onDelete }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardLeft}>
        <View style={styles.vehicleIcon}>
          <Ionicons name="car" size={22} color={Colors.primary} />
        </View>
        <View>
          <Text style={styles.vehicleNum}>{vehicle.vehicleNumberMasked}</Text>
          {vehicle.ownerName
            ? <Text style={styles.ownerName}>{vehicle.ownerName}</Text>
            : <Text style={styles.ownerPlaceholder}>No owner name</Text>}
        </View>
      </View>
      <TouchableOpacity onPress={() => onDelete(vehicle)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <Ionicons name="trash-outline" size={20} color={Colors.danger} />
      </TouchableOpacity>
    </View>
  );
}

export default function VehiclesScreen() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const { control, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
  });

  const fetchVehicles = useCallback(async () => {
    try {
      const { data } = await vehiclesApi.list();
      setVehicles(data.data ?? []);
    } catch { } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchVehicles(); }, []);

  const handleAdd = async ({ vehicleNumber, ownerName }) => {
    try {
      const { data } = await vehiclesApi.add(vehicleNumber, ownerName);
      setVehicles((prev) => [data.data, ...prev]);
      reset();
      setShowModal(false);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error ?? 'Could not add vehicle');
    }
  };

  const handleDelete = (vehicle) => {
    Alert.alert(
      'Remove Vehicle',
      `Remove ${vehicle.vehicleNumberMasked}? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove', style: 'destructive', onPress: async () => {
            try {
              await vehiclesApi.remove(vehicle.id);
              setVehicles((prev) => prev.filter((v) => v.id !== vehicle.id));
            } catch (err) {
              Alert.alert('Error', err.response?.data?.error ?? 'Could not remove vehicle');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <Text style={styles.title}>My Vehicles</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowModal(true)}>
          <Ionicons name="add" size={20} color="#fff" />
          <Text style={styles.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={vehicles}
          keyExtractor={(i) => i.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => <VehicleCard vehicle={item} onDelete={handleDelete} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="car-outline" size={48} color={Colors.textMuted} />
              <Text style={styles.emptyText}>No vehicles added yet</Text>
              <Text style={styles.emptyHint}>Tap Add to register your vehicle</Text>
            </View>
          }
        />
      )}

      {/* Add Vehicle Modal */}
      <Modal visible={showModal} animationType="slide" transparent onRequestClose={() => setShowModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Add Vehicle</Text>
            <Text style={styles.modalHint}>Indian format: MH12AB1234</Text>

            <Controller
              control={control}
              name="vehicleNumber"
              render={({ field: { onChange, value } }) => (
                <View style={styles.fieldWrap}>
                  <Text style={styles.label}>Vehicle Number *</Text>
                  <TextInput
                    style={[styles.input, errors.vehicleNumber && styles.inputError]}
                    placeholder="MH12AB1234"
                    placeholderTextColor={Colors.textMuted}
                    onChangeText={(t) => onChange(t.toUpperCase())}
                    value={value}
                    autoCapitalize="characters"
                    autoCorrect={false}
                  />
                  {errors.vehicleNumber && <Text style={styles.errorText}>{errors.vehicleNumber.message}</Text>}
                </View>
              )}
            />

            <Controller
              control={control}
              name="ownerName"
              render={({ field: { onChange, value } }) => (
                <View style={styles.fieldWrap}>
                  <Text style={styles.label}>Owner Name (optional)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Aditya Patil"
                    placeholderTextColor={Colors.textMuted}
                    onChangeText={onChange}
                    value={value}
                  />
                </View>
              )}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => { reset(); setShowModal(false); }}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, isSubmitting && styles.btnDisabled]}
                onPress={handleSubmit(handleAdd)}
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? <ActivityIndicator color="#fff" size="small" />
                  : <Text style={styles.saveBtnText}>Add Vehicle</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md },
  title: { fontSize: Typography.fontSizeXl, fontWeight: Typography.fontWeightBold, color: Colors.textPrimary },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.primary, borderRadius: Radii.full, paddingHorizontal: 14, paddingVertical: 8 },
  addBtnText: { color: '#fff', fontWeight: Typography.fontWeightSemibold, fontSize: Typography.fontSizeSm },
  list: { padding: Spacing.lg, gap: 10 },
  card: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Colors.bgCard, borderRadius: Radii.lg, padding: Spacing.md, borderWidth: 1, borderColor: Colors.border },
  cardLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  vehicleIcon: { width: 44, height: 44, borderRadius: Radii.md, backgroundColor: Colors.primary + '20', justifyContent: 'center', alignItems: 'center' },
  vehicleNum: { fontSize: Typography.fontSizeMd, fontWeight: Typography.fontWeightBold, color: Colors.textPrimary, letterSpacing: 1.5 },
  ownerName: { fontSize: Typography.fontSizeXs, color: Colors.textSecondary, marginTop: 2 },
  ownerPlaceholder: { fontSize: Typography.fontSizeXs, color: Colors.textMuted, marginTop: 2 },
  empty: { alignItems: 'center', paddingTop: 80, gap: 8 },
  emptyText: { fontSize: Typography.fontSizeMd, color: Colors.textSecondary },
  emptyHint: { fontSize: Typography.fontSizeSm, color: Colors.textMuted },
  modalOverlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: Colors.bgCard, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: Spacing.lg, paddingBottom: 40 },
  modalHandle: { width: 40, height: 4, backgroundColor: Colors.border, borderRadius: 2, alignSelf: 'center', marginBottom: Spacing.lg },
  modalTitle: { fontSize: Typography.fontSizeXl, fontWeight: Typography.fontWeightBold, color: Colors.textPrimary, marginBottom: 4 },
  modalHint: { fontSize: Typography.fontSizeSm, color: Colors.textSecondary, marginBottom: Spacing.lg },
  fieldWrap: { marginBottom: Spacing.md },
  label: { fontSize: Typography.fontSizeSm, color: Colors.textSecondary, marginBottom: 6 },
  input: { backgroundColor: Colors.bgInput, borderRadius: Radii.md, borderWidth: 1, borderColor: Colors.border, color: Colors.textPrimary, fontSize: Typography.fontSizeMd, paddingHorizontal: Spacing.md, paddingVertical: 14 },
  inputError: { borderColor: Colors.danger },
  errorText: { color: Colors.danger, fontSize: Typography.fontSizeXs, marginTop: 4 },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: Spacing.sm },
  cancelBtn: { flex: 1, borderRadius: Radii.md, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  cancelBtnText: { color: Colors.textSecondary, fontWeight: Typography.fontWeightMedium },
  saveBtn: { flex: 2, borderRadius: Radii.md, paddingVertical: 14, alignItems: 'center', backgroundColor: Colors.primary },
  saveBtnText: { color: '#fff', fontWeight: Typography.fontWeightSemibold },
  btnDisabled: { opacity: 0.6 },
});
