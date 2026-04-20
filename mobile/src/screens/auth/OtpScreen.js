import React, { useState, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { Colors, Spacing, Radii, Typography } from '../../theme/tokens';
import { authApi } from '../../api/client';
import { useAuthStore } from '../../store/authStore';

const OTP_LENGTH = 6;

export default function OtpScreen({ route, navigation }) {
  const { phone } = route.params;
  const { login } = useAuthStore();
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const inputRef = useRef(null);

  const maskedPhone = `+91 ****${phone.slice(-4)}`;

  const handleVerify = async () => {
    if (otp.length !== OTP_LENGTH) {
      Alert.alert('Enter OTP', `Please enter all ${OTP_LENGTH} digits`);
      return;
    }
    setLoading(true);
    try {
      const { data } = await authApi.verifyOtp(phone, otp);
      await login(data.data.accessToken, data.data.refreshToken);
    } catch (err) {
      const msg = err.response?.data?.error ?? 'Invalid or expired OTP';
      Alert.alert('Verification Failed', msg);
      setOtp('');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      await authApi.register(phone, ''); // triggers OTP resend on 409 from server
    } catch {
      // Expected — user already exists, OTP still resent server-side
    } finally {
      setResending(false);
      Alert.alert('OTP Sent', `A new OTP has been sent to ${maskedPhone}`);
    }
  };

  // Render individual digit boxes
  const digits = otp.split('').concat(Array(OTP_LENGTH - otp.length).fill(''));

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>

      <View style={styles.content}>
        <Text style={styles.title}>Verify your number</Text>
        <Text style={styles.subtitle}>
          Enter the {OTP_LENGTH}-digit code sent to{'\n'}
          <Text style={styles.phone}>{maskedPhone}</Text>
        </Text>

        {/* Invisible real input + visual boxes */}
        <TouchableOpacity activeOpacity={1} onPress={() => inputRef.current?.focus()}>
          <View style={styles.digitRow}>
            {digits.map((d, i) => (
              <View
                key={i}
                style={[
                  styles.digitBox,
                  otp.length === i && styles.digitBoxActive,
                  d && styles.digitBoxFilled,
                ]}
              >
                <Text style={styles.digitText}>{d || ''}</Text>
              </View>
            ))}
          </View>
        </TouchableOpacity>

        <TextInput
          ref={inputRef}
          value={otp}
          onChangeText={(t) => setOtp(t.replace(/[^0-9]/g, '').slice(0, OTP_LENGTH))}
          keyboardType="number-pad"
          maxLength={OTP_LENGTH}
          style={styles.hiddenInput}
          autoFocus
        />

        <TouchableOpacity
          style={[styles.btn, (loading || otp.length !== OTP_LENGTH) && styles.btnDisabled]}
          onPress={handleVerify}
          disabled={loading || otp.length !== OTP_LENGTH}
          activeOpacity={0.8}
        >
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.btnText}>Verify & Continue</Text>}
        </TouchableOpacity>

        <TouchableOpacity onPress={handleResend} disabled={resending} style={styles.resendWrap}>
          <Text style={styles.resendText}>
            {resending ? 'Sending…' : "Didn't receive it? "}
            {!resending && <Text style={styles.resendLink}>Resend OTP</Text>}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg, padding: Spacing.lg },
  back: { marginTop: 48, marginBottom: Spacing.xl },
  backText: { color: Colors.primary, fontSize: Typography.fontSizeMd },
  content: { flex: 1, justifyContent: 'center' },
  title: { fontSize: Typography.fontSize2xl, fontWeight: Typography.fontWeightBold, color: Colors.textPrimary, marginBottom: Spacing.sm },
  subtitle: { fontSize: Typography.fontSizeMd, color: Colors.textSecondary, marginBottom: Spacing.xl, lineHeight: 24 },
  phone: { color: Colors.textPrimary, fontWeight: Typography.fontWeightSemibold },
  digitRow: { flexDirection: 'row', justifyContent: 'center', gap: 12, marginBottom: Spacing.xl },
  digitBox: { width: 48, height: 60, borderRadius: Radii.md, borderWidth: 2, borderColor: Colors.border, backgroundColor: Colors.bgInput, justifyContent: 'center', alignItems: 'center' },
  digitBoxActive: { borderColor: Colors.primary },
  digitBoxFilled: { borderColor: Colors.primaryLight },
  digitText: { fontSize: Typography.fontSizeXl, fontWeight: Typography.fontWeightBold, color: Colors.textPrimary },
  hiddenInput: { position: 'absolute', opacity: 0, width: 0, height: 0 },
  btn: { backgroundColor: Colors.primary, borderRadius: Radii.md, paddingVertical: 16, alignItems: 'center' },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: '#fff', fontSize: Typography.fontSizeMd, fontWeight: Typography.fontWeightSemibold },
  resendWrap: { alignItems: 'center', marginTop: Spacing.lg },
  resendText: { color: Colors.textSecondary, fontSize: Typography.fontSizeSm },
  resendLink: { color: Colors.primary, fontWeight: Typography.fontWeightSemibold },
});
