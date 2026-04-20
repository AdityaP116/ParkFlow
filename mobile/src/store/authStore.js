import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { authApi } from '../api/client';

export const useAuthStore = create((set, get) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isLoading: true, // true on app start while we check stored tokens

  // ─── Bootstrap (called once on app launch) ──────────────────────────────────
  bootstrap: async () => {
    try {
      const token = await SecureStore.getItemAsync('accessToken');
      if (token) {
        set({ accessToken: token, isAuthenticated: true });
      }
    } catch {
      // Secure store unavailable — treat as logged out
    } finally {
      set({ isLoading: false });
    }
  },

  // ─── Login + OTP flow ────────────────────────────────────────────────────────
  login: async (accessToken, refreshToken) => {
    await SecureStore.setItemAsync('accessToken', accessToken);
    await SecureStore.setItemAsync('refreshToken', refreshToken);
    set({ accessToken, isAuthenticated: true });
  },

  // ─── Logout ──────────────────────────────────────────────────────────────────
  logout: async () => {
    try {
      const refreshToken = await SecureStore.getItemAsync('refreshToken');
      if (refreshToken) await authApi.logout(refreshToken);
    } catch { /* ignore — clear locally regardless */ }
    await SecureStore.deleteItemAsync('accessToken');
    await SecureStore.deleteItemAsync('refreshToken');
    set({ user: null, accessToken: null, isAuthenticated: false });
  },
}));
