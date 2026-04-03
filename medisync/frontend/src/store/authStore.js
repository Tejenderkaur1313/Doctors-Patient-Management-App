import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '../services/api';

const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      loading: false,
      error: null,

      login: async (email, password, role) => {
        set({ loading: true, error: null });
        try {
          const { data } = await api.post('/auth/login', { email, password, role });
          localStorage.setItem('medisync_token', data.token);
          set({ user: data.user, token: data.token, isAuthenticated: true, loading: false });
          return { success: true };
        } catch (err) {
          const msg = err.response?.data?.message || 'Login failed.';
          const errors = err.response?.data?.errors || {};
          set({ loading: false, error: msg });
          return { success: false, message: msg, errors };
        }
      },

      register: async (payload) => {
        set({ loading: true, error: null });
        try {
          const { data } = await api.post('/auth/register', payload);
          localStorage.setItem('medisync_token', data.token);
          set({ user: data.user, token: data.token, isAuthenticated: true, loading: false });
          return { success: true };
        } catch (err) {
          const msg = err.response?.data?.message || 'Registration failed.';
          const errors = err.response?.data?.errors || {};
          set({ loading: false, error: msg });
          return { success: false, message: msg, errors };
        }
      },

      logout: async () => {
        try { await api.post('/auth/logout'); } catch {}
        localStorage.removeItem('medisync_token');
        set({ user: null, token: null, isAuthenticated: false });
      },

      fetchMe: async () => {
        try {
          const { data } = await api.get('/auth/me');
          set({ user: data.user });
        } catch {
          get().logout();
        }
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: 'medisync_auth',
      partialize: (s) => ({ user: s.user, token: s.token, isAuthenticated: s.isAuthenticated }),
    }
  )
);

export default useAuthStore;
