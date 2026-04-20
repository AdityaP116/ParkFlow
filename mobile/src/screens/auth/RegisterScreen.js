import React from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert, ScrollView,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Colors, Spacing, Radii, Typography } from '../../theme/tokens';
import { authApi } from '../../api/client';

const schema = z.object({
  phone: z.string().regex(/^[6-9][0-9]{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  password: z
    .string()
    .min(8, 'At least 8 characters')
    .regex(/[A-Z]/, 'Include at least one uppercase letter')
    .regex(/[0-9]/, 'Include at least one digit'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export default function RegisterScreen({ navigation }) {
  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
  });

  const onSubmit = async ({ phone, password }) => {
    try {
      await authApi.register(phone, password);
      navigation.navigate('Otp', { phone });
    } catch (err) {
      const msg = err.response?.data?.error ?? 'Registration failed. Try again.';
      Alert.alert('Error', msg);
    }
  };

  const Field = ({ name, label, placeholder, extra = {} }) => (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, value } }) => (
        <View style={styles.fieldWrap}>
          <Text style={styles.label}>{label}</Text>
          <TextInput
            style={[styles.input, errors[name] && styles.inputError]}
            placeholder={placeholder}
            placeholderTextColor={Colors.textMuted}
            onChangeText={onChange}
            value={value}
            {...extra}
          />
          {errors[name] && <Text style={styles.errorText}>{errors[name].message}</Text>}
        </View>
      )}
    />
  );

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <Text style={styles.logo}>ParkFlow</Text>
        <Text style={styles.subtitle}>Smart Parking, Simplified</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Create account</Text>

        <Field name="phone" label="Mobile Number" placeholder="98765 43210"
          extra={{ keyboardType: 'phone-pad', maxLength: 10, autoComplete: 'tel' }} />
        <Field name="password" label="Password" placeholder="Min 8 chars, 1 uppercase, 1 digit"
          extra={{ secureTextEntry: true, autoComplete: 'new-password' }} />
        <Field name="confirmPassword" label="Confirm Password" placeholder="Re-enter password"
          extra={{ secureTextEntry: true }} />

        <TouchableOpacity
          style={[styles.btn, isSubmitting && styles.btnDisabled]}
          onPress={handleSubmit(onSubmit)}
          disabled={isSubmitting}
          activeOpacity={0.8}
        >
          {isSubmitting
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.btnText}>Send OTP</Text>}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.link}>
          <Text style={styles.linkText}>Already have an account? <Text style={styles.linkAccent}>Login</Text></Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Colors.bg },
  container: { flexGrow: 1, justifyContent: 'center', padding: Spacing.lg },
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
