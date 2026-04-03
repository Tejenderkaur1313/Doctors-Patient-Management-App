import { create } from 'zustand';
import api from '../services/api';

const usePatientStore = create((set, get) => ({
  patients: [],
  selected: null,
  loading: false,
  error: null,
  total: 0,
  filters: { search: '', blood_group: '', gender: '' },

  setFilters: (f) => set({ filters: { ...get().filters, ...f } }),

  fetchPatients: async () => {
    set({ loading: true, error: null });
    try {
      const { filters } = get();
      const params = new URLSearchParams(
        Object.fromEntries(Object.entries(filters).filter(([, v]) => v))
      );
      const { data } = await api.get(`/patients?${params}`);
      set({ patients: data.data, total: data.total, loading: false });
    } catch (err) {
      set({ error: err.response?.data?.message || 'Failed to fetch patients.', loading: false });
    }
  },

  fetchPatient: async (id) => {
    set({ loading: true });
    try {
      const { data } = await api.get(`/patients/${id}`);
      set({ selected: data.data, loading: false });
      return data.data;
    } catch {
      set({ loading: false });
    }
  },

  updatePatient: async (id, payload) => {
    try {
      const { data } = await api.put(`/patients/${id}`, payload);
      await get().fetchPatients();
      return { success: true, message: data.message };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Update failed.', errors: err.response?.data?.errors };
    }
  },

  deletePatient: async (id) => {
    try {
      await api.delete(`/patients/${id}`);
      set((s) => ({ patients: s.patients.filter((p) => p.id !== id) }));
      return { success: true };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Delete failed.' };
    }
  },

  uploadFile: async (patientId, formData) => {
    try {
      const { data } = await api.post(`/patients/${patientId}/files`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return { success: true, message: data.message };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Upload failed.' };
    }
  },

  fetchFiles: async (patientId) => {
    try {
      const { data } = await api.get(`/patients/${patientId}/files`);
      return data.data;
    } catch { return []; }
  },
}));

export default usePatientStore;
