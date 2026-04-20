import React from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Colors, Spacing, Radii, Typography } from '../../theme/tokens';
import { authApi } from '../../api/client';
import { useAuthStore } from '../../store/authStore';

const schema = z.object({
  phone: z.string().regex(/^[6-9][0-9]{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  password: z.string().min(1, 'Password is required'),
});

export default function LoginScreen({ navigation }) {
  const { login } = useAuthStore();
  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
  });

  const onSubmit = async ({ phone, password }) => {
    try {
      const { data } = await authApi.login(phone, password);
      await login(data.data.accessToken, data.data.refreshToken);
    } catch (err) {
      const msg = err.response?.data?.error ?? 'Login failed. Please try again.';
      // If unverified — navigate to OTP
      if (err.response?.status === 403) {
        Alert.alert('Verify Phone', msg, [
          { text: 'Enter OTP', onPress: () => navigation.navigate('Otp', { phone }) },
        ]);
        return;
      }
      Alert.alert('Login Failed', msg);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>ParkFlow</Text>
        <Text style={styles.subtitle}>Smart Parking, Simplified</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Welcome back</Text>

        <Controller
          control={control}
          name="phone"
          render={({ field: { onChange, value } }) => (
            <View style={styles.fieldWrap}>
              <Text style={styles.label}>Mobile Number</Text>
              <TextInput
                style={[styles.input, errors.phone && styles.inputError]}
                placeholder="+91 98765 43210"
                placeholderTextColor={Colors.textMuted}
                keyboardType="phone-pad"
                maxLength={10}
                onChangeText={onChange}
                value={value}
                autoComplete="tel"
              />
              {errors.phone && <Text style={styles.errorText}>{errors.phone.message}</Text>}
            </View>
          )}
        />

        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, value } }) => (
            <View style={styles.fieldWrap}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                style={[styles.input, errors.password && styles.inputError]}
                placeholder="••••••••"
                placeholderTextColor={Colors.textMuted}
                secureTextEntry
                onChangeText={onChange}
                value={value}
                autoComplete="password"
              />
              {errors.password && <Text style={styles.errorText}>{errors.password.message}</Text>}
            </View>
          )}
        />

        <TouchableOpacity
          style={[styles.btn, isSubmitting && styles.btnDisabled]}
          onPress={handleSubmit(onSubmit)}
          disabled={isSubmitting}
          activeOpacity={0.8}
        >
          {isSubmitting
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.btnText}>Login</Text>}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('Register')} style={styles.link}>
          <Text style={styles.linkText}>Don't have an account? <Text style={styles.linkAccent}>Register</Text></Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg, justifyContent: 'center', padding: Spacing.lg },
  header: { alignItems: 'center', marginBottom: Spacing.xl },
  logo: { fontSize: Typography.fontSize3xl, fontWeight: Typography.fontWeightBold, color: Colors.primary, letterSpacing: -1 },
  subtitle: { fontSize: Typography.fontSizeSm, color: Colors.textSecondary, marginTop: 4 },
  card: { backgroundColor: Colors.bgCard, borderRadius: Radii.xl, padding: Spacing.lg, borderWidth: 1, borderColor: Colors.border },
  title: { fontSize: Typography.fontSizeXl, fontWeight: Typography.fontWeightBold, color: Colors.textPrimary, marginBottom: Spacing.lg },
  fieldWrap: { marginBottom: Spacing.md },
  label: { fontSize: Typography.fontSizeSm, color: Colors.textSecondary, marginBottom: 6, fontWeight: Typography.fontWeightMedium },
  input: { backgroundColor: Colors.bgInput, borderRadius: Radii.md, borderWidth: 1, borderColor: Colors.border, color: Colors.textPrimary, fontSize: Typography.fontSizeMd, paddingHorizontal: Spacing.md, paddingVertical: 14 },
  inputError: { borderColor: Colors.danger },
  errorText: { color: Colors.danger, fontSize: Typography.fontSizeXs, marginTop: 4 },
  btn: { backgroundColor: Colors.primary, borderRadius: Radii.md, paddingVertical: 16, alignItems: 'center', marginTop: Spacing.sm },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: '#fff', fontSize: Typography.fontSizeMd, fontWeight: Typography.fontWeightSemibold },
  link: { alignItems: 'center', marginTop: Spacing.lg },
  linkText: { color: Colors.textSecondary, fontSize: Typography.fontSizeSm },
  linkAccent: { color: Colors.primary, fontWeight: Typography.fontWeightSemibold },
});
