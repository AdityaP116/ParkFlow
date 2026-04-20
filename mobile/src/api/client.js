import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

// ─── Base URL: update for production ─────────────────────────────────────────
const BASE_URL = __DEV__
  ? 'http://192.168.1.1:3000/api/v1'   // ← replace with your local IP
  : 'https://api.parkflow.app/api/v1'; // ← production URL

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// ─── Request interceptor — inject access token ────────────────────────────────
api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Response interceptor — handle 401 with token refresh ────────────────────
let isRefreshing = false;
let pendingQueue = [];

function processQueue(error, token = null) {
  pendingQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token)));
  pendingQueue = [];
}

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status !== 401 || original._retry) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingQueue.push({ resolve, reject });
      })
        .then((token) => {
          original.headers.Authorization = `Bearer ${token}`;
          return api(original);
        })
        .catch(Promise.reject);
    }

    original._retry = true;
    isRefreshing = true;

    try {
      const refreshToken = await SecureStore.getItemAsync('refreshToken');
      if (!refreshToken) throw new Error('No refresh token');

      const { data } = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken });
      const { accessToken, refreshToken: newRefresh } = data.data;

      await SecureStore.setItemAsync('accessToken', accessToken);
      await SecureStore.setItemAsync('refreshToken', newRefresh);

      api.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
      processQueue(null, accessToken);
      original.headers.Authorization = `Bearer ${accessToken}`;
      return api(original);
    } catch (err) {
      processQueue(err, null);
      // Wipe tokens — force re-login
      await SecureStore.deleteItemAsync('accessToken');
      await SecureStore.deleteItemAsync('refreshToken');
      return Promise.reject(err);
    } finally {
      isRefreshing = false;
    }
  }
);

// ─── Auth API ─────────────────────────────────────────────────────────────────
export const authApi = {
  register: (phone, password) => api.post('/auth/register', { phone, password }),
  verifyOtp: (phone, otp) => api.post('/auth/verify-otp', { phone, otp }),
  login: (phone, password) => api.post('/auth/login', { phone, password }),
  refresh: (refreshToken) => api.post('/auth/refresh', { refreshToken }),
  logout: (refreshToken) => api.post('/auth/logout', { refreshToken }),
  logoutAll: () => api.post('/auth/logout-all'),
};

// ─── Vehicles API ─────────────────────────────────────────────────────────────
export const vehiclesApi = {
  list: () => api.get('/vehicles'),
  add: (vehicleNumber, ownerName) => api.post('/vehicles', { vehicleNumber, ownerName }),
  remove: (id) => api.delete(`/vehicles/${id}`),
};

// ─── Sessions API ─────────────────────────────────────────────────────────────
export const sessionsApi = {
  start: (vehicleId) => api.post('/sessions', { vehicleId }),
  end: (id) => api.patch(`/sessions/${id}/exit`),
  getActive: () => api.get('/sessions/my-sessions/active'),
  getHistory: (page = 1, limit = 20, status) =>
    api.get('/sessions/my-sessions', { params: { page, limit, ...(status ? { status } : {}) } }),
};
