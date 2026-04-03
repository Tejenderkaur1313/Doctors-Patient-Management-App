import { create } from 'zustand';
import api from '../services/api';

const useAppointmentStore = create((set, get) => ({
  appointments: [],
  loading: false,
  error: null,
  filters: { status: '', doctor_id: '', patient_id: '', date_from: '', date_to: '' },

  setFilters: (f) => set({ filters: { ...get().filters, ...f } }),

  fetchAppointments: async () => {
    set({ loading: true, error: null });
    try {
      const params = new URLSearchParams(
        Object.fromEntries(Object.entries(get().filters).filter(([, v]) => v))
      );
      const { data } = await api.get(`/appointments?${params}`);
      set({ appointments: data.data, loading: false });
    } catch (err) {
      set({ error: err.response?.data?.message || 'Failed to load appointments.', loading: false });
    }
  },

  createAppointment: async (payload) => {
    try {
      const { data } = await api.post('/appointments', payload);
      await get().fetchAppointments();
      return { success: true, message: data.message };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Booking failed.', errors: err.response?.data?.errors };
    }
  },

  updateStatus: async (id, status, notes) => {
    try {
      const { data } = await api.put(`/appointments/${id}/status`, { status, notes });
      set((s) => ({
        appointments: s.appointments.map((a) => a.id === id ? { ...a, status } : a),
      }));
      return { success: true, message: data.message };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Update failed.' };
    }
  },

  cancelAppointment: async (id) => {
    try {
      await api.delete(`/appointments/${id}`);
      set((s) => ({
        appointments: s.appointments.map((a) => a.id === id ? { ...a, status: 'cancelled' } : a),
      }));
      return { success: true };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Cancel failed.' };
    }
  },
}));

export default useAppointmentStore;
