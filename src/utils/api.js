import axios from 'axios';

const API_URL = import.meta.env.VITE_API_BASE_URL || "http://192.168.0.102:5000/api";
const ADMIN_KEY = import.meta.env.VITE_ADMIN_API_KEY;

// Bikin instance axios khusus admin biar ga capek ngetik header terus-terusan
const adminApi = axios.create({
  baseURL: API_URL,
  headers: {
    'x-admin-api-key': ADMIN_KEY,
    'Content-Type': 'application/json'
  }
});

export const silsilahService = {
  // 1. Tarik Data Pohon (Buat ditampilin di Canvas)
  getTree: () => adminApi.get('/silsilah'),
  
  // 2. Tarik Data Datar (Buat ditampilin di Tabel Admin)
  getFlatData: () => adminApi.get('/admin/silsilah'),
  
  // 3. Tambah Anggota Baru
  tambahData: (data) => adminApi.post('/admin/silsilah', data),
  
  // 4. Edit Data
  editData: (id, data) => adminApi.put(`/admin/silsilah/${id}`, data),
  
  // 5. Hapus Data
  hapusData: (id) => adminApi.delete(`/admin/silsilah/${id}`)
};