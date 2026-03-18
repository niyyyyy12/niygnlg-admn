import React, { useState, useEffect } from "react";

export default function AdminModal({ 
  isOpen, onClose, flatData, onRefresh, modalAction, setModalAction 
}) {
  const [formData, setFormData] = useState({ 
    id: null, nama: "", jenis_kelamin: "L", ayah_id: "", ibu_id: "", pasangan_id: "" 
  });
  
  const [isInputManual, setIsInputManual] = useState(false);
  const [namaPasanganBaru, setNamaPasanganBaru] = useState("");

  useEffect(() => {
    setIsInputManual(false);
    setNamaPasanganBaru("");

    if (modalAction.type === 'edit' && modalAction.data) {
      setFormData({
        id: modalAction.data.id, nama: modalAction.data.nama, jenis_kelamin: modalAction.data.jenis_kelamin || "L",
        ayah_id: modalAction.data.ayah_id || "", ibu_id: modalAction.data.ibu_id || "", pasangan_id: modalAction.data.pasangan_id || "" 
      });
    } else if (modalAction.type === 'add_child' && modalAction.data) {
      const isLaki = modalAction.data.jenis_kelamin === 'L';
      setFormData({ 
        id: null, nama: "", jenis_kelamin: "L", 
        ayah_id: isLaki ? modalAction.data.id : "", ibu_id: !isLaki ? modalAction.data.id : "", pasangan_id: "" 
      });
    } else if (modalAction.type === 'add_spouse' && modalAction.data) {
      setIsInputManual(true);
      setFormData({
        id: null, nama: "", jenis_kelamin: modalAction.data.jenis_kelamin === 'L' ? 'P' : 'L', 
        ayah_id: "", ibu_id: "", pasangan_id: "" 
      });
    } else {
      setFormData({ id: null, nama: "", jenis_kelamin: "L", ayah_id: "", ibu_id: "", pasangan_id: "" });
    }
  }, [modalAction]);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (modalAction.type === 'add_spouse') {
        if (isInputManual) {
          await window.silsilahAPI.tambahData({
            nama: formData.nama, jenis_kelamin: formData.jenis_kelamin,
            ayah_id: "", ibu_id: "", pasangan_id: modalAction.data.id 
          });
        } else {
          const guestId = parseInt(formData.pasangan_id);
          const guestData = flatData.find(item => item.id === guestId);
          if (!guestData) return alert("Pilih dulu anggota keluarganya!");
          await window.silsilahAPI.editData(guestId, { ...guestData, pasangan_id: modalAction.data.id });
        }
        alert("Pasangan berhasil terhubung!");
      } 
      else {
        let dataToSubmit = { ...formData };
        if (isInputManual && namaPasanganBaru.trim() !== "") {
          const resPasangan = await window.silsilahAPI.tambahData({
            nama: namaPasanganBaru, jenis_kelamin: formData.jenis_kelamin === 'L' ? 'P' : 'L', 
            ayah_id: "", ibu_id: "", pasangan_id: "" 
          });
          dataToSubmit.pasangan_id = resPasangan.data.id;
        }

        if (modalAction.type === "edit") {
          await window.silsilahAPI.editData(dataToSubmit.id, dataToSubmit);
          alert("Data berhasil diupdate!");
        } else {
          await window.silsilahAPI.tambahData(dataToSubmit);
          alert("Anggota baru berhasil ditambah!");
        }
      }
      onRefresh();
      setModalAction({ type: 'add', data: null }); 
      onClose(); 
    } catch (error) { alert("Gagal: " + (error.response?.data?.error || error.message)); }
  };

  if (!isOpen) return null;

  return (
    <div style={{ position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh", backgroundColor: "rgba(0, 0, 0, 0.5)", backdropFilter: "blur(4px)", zIndex: 9999, display: "flex", justifyContent: "center", alignItems: "center", padding: "20px", boxSizing: "border-box" }}>
      <div style={{ background: "#ffffff", width: "100%", maxWidth: "450px", maxHeight: "90vh", overflowY: "auto", borderRadius: "12px", padding: "24px", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)", display: "flex", flexDirection: "column" }}>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2 style={{ margin: 0, fontSize: "18px", color: "#1e293b" }}>
            {modalAction.type === "edit" ? "✏️ Edit Anggota" : modalAction.type === "add_child" ? "➕ Tambah Anak Baru" : modalAction.type === "add_spouse" ? "💍 Tambah Pasangan" : "➕ Tambah Leluhur Baru"}
          </h2>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: "20px", cursor: "pointer", color: "#94a3b8" }}>✖</button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          
          {modalAction.type === 'add_spouse' ? (
            <div style={{ background: "#f8fafc", padding: "15px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <p style={{ fontSize: "13px", color: "#64748b", marginBottom: "15px" }}>Untuk: <strong>{modalAction.data?.nama}</strong></p>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "15px", background: "#fef3c7", padding: "10px", borderRadius: "6px" }}>
                <label style={{ fontSize: "13px", cursor: "pointer", display: "flex", alignItems: "center", gap: "5px" }}><input type="radio" checked={isInputManual} onChange={() => setIsInputManual(true)} /> Orang Luar (Ketik Baru)</label>
                <label style={{ fontSize: "13px", cursor: "pointer", display: "flex", alignItems: "center", gap: "5px" }}><input type="radio" checked={!isInputManual} onChange={() => setIsInputManual(false)} /> Keluarga (Pilih Nama)</label>
              </div>
              
              {isInputManual ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  <input type="text" name="nama" value={formData.nama} onChange={handleChange} placeholder="Ketik Nama Pasangan..." required style={{ padding: "10px", borderRadius: "6px", border: "1px solid #10b981", outline: "none" }} />
                  <select name="jenis_kelamin" value={formData.jenis_kelamin} onChange={handleChange} style={{ padding: "10px", borderRadius: "6px", border: "1px solid #cbd5e1" }}>
                    <option value="L">Laki-laki (L)</option><option value="P">Perempuan (P)</option>
                  </select>
                </div>
              ) : (
                <select name="pasangan_id" value={formData.pasangan_id} onChange={handleChange} required style={{ width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid #10b981" }}>
                  <option value="">-- Pilih dari Anggota --</option>
                  {flatData.filter(item => item.id !== modalAction.data.id).map(item => <option key={item.id} value={item.id}>{item.nama}</option>)}
                </select>
              )}
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <input type="text" name="nama" value={formData.nama} onChange={handleChange} placeholder="Nama Lengkap" required style={{ padding: "10px", borderRadius: "6px", border: "1px solid #cbd5e1" }} />
              <select name="jenis_kelamin" value={formData.jenis_kelamin} onChange={handleChange} style={{ padding: "10px", borderRadius: "6px", border: "1px solid #cbd5e1" }}>
                <option value="L">Laki-laki (L)</option><option value="P">Perempuan (P)</option>
              </select>
              <select name="ayah_id" value={formData.ayah_id} onChange={handleChange} style={{ padding: "10px", borderRadius: "6px", border: "1px solid #cbd5e1" }}>
                <option value="">-- Pilih Ayah (Opsional) --</option>
                {flatData.filter(item => item.jenis_kelamin === 'L').map(item => <option key={item.id} value={item.id}>Ayah: {item.nama}</option>)}
              </select>
              <select name="ibu_id" value={formData.ibu_id} onChange={handleChange} style={{ padding: "10px", borderRadius: "6px", border: "1px solid #cbd5e1" }}>
                <option value="">-- Pilih Ibu (Opsional) --</option>
                {flatData.filter(item => item.jenis_kelamin === 'P').map(item => <option key={item.id} value={item.id}>Ibu: {item.nama}</option>)}
              </select>
              <div style={{ background: "#fef3c7", padding: "10px", borderRadius: "6px", border: "1px solid #fde68a" }}>
                <label style={{ fontSize: "13px", fontWeight: "bold", display: "flex", alignItems: "center", gap: "5px", marginBottom: "8px" }}><input type="checkbox" checked={isInputManual} onChange={(e) => setIsInputManual(e.target.checked)} /> Pasangan Baru (Orang Luar)</label>
                {isInputManual ? (
                  <input type="text" value={namaPasanganBaru} onChange={(e) => setNamaPasanganBaru(e.target.value)} placeholder="Ketik nama pasangan..." style={{ width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid #cbd5e1", boxSizing: 'border-box' }} />
                ) : (
                  <select name="pasangan_id" value={formData.pasangan_id} onChange={handleChange} style={{ width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid #cbd5e1" }}>
                    <option value="">-- Jomblo / Pilih Pasangan --</option>
                    {flatData.filter(item => item.id !== formData.id).map(item => <option key={item.id} value={item.id}>💍 {item.nama}</option>)}
                  </select>
                )}
              </div>
            </div>
          )}

          <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
            <button type="button" onClick={onClose} style={{ flex: 1, padding: "12px", background: "#f1f5f9", color: "#475569", border: "1px solid #cbd5e1", borderRadius: "6px", fontWeight: "bold", cursor: "pointer" }}>Batal</button>
            <button type="submit" style={{ flex: 2, padding: "12px", background: "#10b981", color: "white", border: "none", borderRadius: "6px", fontWeight: "bold", cursor: "pointer" }}>
              {modalAction.type === "edit" ? "💾 Simpan Update" : "✅ Simpan Data"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}