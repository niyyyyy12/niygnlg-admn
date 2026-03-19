import React, { useState, useEffect } from "react";

export default function AdminModal({ isOpen, onClose, flatData, onRefresh, modalAction, setModalAction }) {
  const [formData, setFormData] = useState({ 
    id: null, nama: "", jenis_kelamin: "L", ayah_id: "", ibu_id: "", pasangan_id: "", status_hubungan: "Menikah" 
  });
  
  const [isInputManual, setIsInputManual] = useState(false);
  const [namaPasanganBaru, setNamaPasanganBaru] = useState("");

  const clickedNode = modalAction.data;
  const isAddingChild = modalAction.type === 'add_child';
  const isClickedMale = clickedNode?.jenis_kelamin === 'L';
  const spouses = clickedNode?.spouses || []; 

  useEffect(() => {
    setIsInputManual(false);
    setNamaPasanganBaru("");

    if (modalAction.type === 'edit' && clickedNode) {
      setFormData({
        id: clickedNode.id, nama: clickedNode.nama, jenis_kelamin: clickedNode.jenis_kelamin || "L",
        ayah_id: clickedNode.ayah_id || "", ibu_id: clickedNode.ibu_id || "", 
        pasangan_id: clickedNode.pasangan_id || "", 
        status_hubungan: clickedNode.status_hubungan || "Menikah" 
      });
    } else if (modalAction.type === 'add_child' && clickedNode) {
      setFormData({ id: null, nama: "", jenis_kelamin: "L", ayah_id: isClickedMale ? clickedNode.id : "", ibu_id: !isClickedMale ? clickedNode.id : "", pasangan_id: "", status_hubungan: "Menikah" });
    } else if (modalAction.type === 'add_spouse' && clickedNode) {
      setIsInputManual(true);
      setFormData({ id: null, nama: "", jenis_kelamin: clickedNode.jenis_kelamin === 'L' ? 'P' : 'L', ayah_id: "", ibu_id: "", pasangan_id: "", status_hubungan: "Menikah" });
    } else {
      setFormData({ id: null, nama: "", jenis_kelamin: "L", ayah_id: "", ibu_id: "", pasangan_id: "", status_hubungan: "Menikah" });
    }
  }, [modalAction, clickedNode, isClickedMale]);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (modalAction.type === 'add_spouse') {
        if (isInputManual) {
          await window.silsilahAPI.tambahData({
            nama: formData.nama, jenis_kelamin: formData.jenis_kelamin,
            ayah_id: "", ibu_id: "", pasangan_id: clickedNode.id, status_hubungan: formData.status_hubungan
          });
        } else {
          const guestId = parseInt(formData.pasangan_id);
          const guestData = flatData.find(item => item.id === guestId);
          if (!guestData) return alert("Pilih dulu anggota keluarganya!");
          await window.silsilahAPI.editData(guestId, { ...guestData, pasangan_id: clickedNode.id, status_hubungan: formData.status_hubungan });
        }
        alert("Pasangan berhasil terhubung!");
      } 
      else if (modalAction.type === 'add_child') {
        let finalAyahId = isClickedMale ? clickedNode.id : formData.ayah_id;
        let finalIbuId = !isClickedMale ? clickedNode.id : formData.ibu_id;

        if (isInputManual && namaPasanganBaru.trim() !== "") {
          const resPasangan = await window.silsilahAPI.tambahData({
            nama: namaPasanganBaru, jenis_kelamin: isClickedMale ? 'P' : 'L',
            ayah_id: "", ibu_id: "", pasangan_id: clickedNode.id, status_hubungan: "Menikah"
          });
          if (isClickedMale) finalIbuId = resPasangan.data.id;
          else finalAyahId = resPasangan.data.id;
        }

        await window.silsilahAPI.tambahData({
          nama: formData.nama, jenis_kelamin: formData.jenis_kelamin,
          ayah_id: finalAyahId, ibu_id: finalIbuId, pasangan_id: "", status_hubungan: "Menikah"
        });
        alert("Anak berhasil ditambah!");
      }
      else {
        let dataToSubmit = { ...formData };
        if (modalAction.type === "edit") {
          await window.silsilahAPI.editData(dataToSubmit.id, dataToSubmit);
          alert("Data berhasil diupdate!");
        } else {
          await window.silsilahAPI.tambahData(dataToSubmit);
          alert("Leluhur baru berhasil ditambah!");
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
              <p style={{ fontSize: "13px", color: "#64748b", marginBottom: "15px" }}>Untuk: <strong>{clickedNode?.nama}</strong></p>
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
                  {flatData.filter(item => item.id !== clickedNode.id).map(item => <option key={item.id} value={item.id}>{item.nama}</option>)}
                </select>
              )}

              {/* DROPDOWN STATUS HUBUNGAN UNTUK PASANGAN BARU */}
              <div style={{marginTop: "10px"}}>
                 <label style={{fontSize: "12px", color: "#64748b", fontWeight: "bold"}}>Status Hubungan:</label>
                 <select name="status_hubungan" value={formData.status_hubungan} onChange={handleChange} style={{ width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid #cbd5e1", marginTop: "5px" }}>
                   <option value="Menikah">💍 Menikah (Aktif)</option>
                   <option value="Cerai">💔 Cerai (Mantan)</option>
                 </select>
              </div>
            </div>
          ) 

          : isAddingChild ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <input type="text" name="nama" value={formData.nama} onChange={handleChange} placeholder="Nama Anak" required style={{ padding: "10px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "15px" }} />
              <select name="jenis_kelamin" value={formData.jenis_kelamin} onChange={handleChange} style={{ padding: "10px", borderRadius: "6px", border: "1px solid #cbd5e1" }}>
                <option value="L">Laki-laki (L)</option><option value="P">Perempuan (P)</option>
              </select>

              <div style={{ marginTop: "5px" }}>
                <label style={{fontSize: "12px", color: "#64748b", fontWeight: "bold"}}>{isClickedMale ? "👨 Ayah" : "👩 Ibu"}:</label>
                <input type="text" value={clickedNode.nama} disabled style={{ width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid #e2e8f0", background: "#f1f5f9", marginTop: "5px", color: "#94a3b8", cursor: "not-allowed" }} />
              </div>

              <div style={{ background: "#f0fdf4", padding: "15px", borderRadius: "8px", border: "1px solid #bbf7d0" }}>
                <label style={{fontSize: "12px", color: "#166534", fontWeight: "bold"}}>{!isClickedMale ? "👨 Pilih Ayah" : "👩 Pilih Ibu"} Kandung:</label>
                
                <div style={{ display: "flex", gap: "15px", margin: "10px 0" }}>
                  <label style={{fontSize: "13px", cursor: "pointer"}}><input type="radio" checked={!isInputManual} onChange={()=>setIsInputManual(false)} /> Dari Pasangan Resmi</label>
                  <label style={{fontSize: "13px", cursor: "pointer"}}><input type="radio" checked={isInputManual} onChange={()=>setIsInputManual(true)} /> Ketik Orang Baru</label>
                </div>

                {!isInputManual ? (
                  <select name={isClickedMale ? "ibu_id" : "ayah_id"} value={isClickedMale ? formData.ibu_id : formData.ayah_id} onChange={handleChange} style={{ width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid #22c55e", outline: "none" }}>
                    <option value="">-- Kosongkan (Bila Tidak Tahu) --</option>
                    {spouses.map(s => <option key={s.id} value={s.id}>{s.name} {s.status_hubungan === 'Cerai' ? '(Mantan)' : ''}</option>)}
                  </select>
                ) : (
                  <input type="text" value={namaPasanganBaru} onChange={(e)=>setNamaPasanganBaru(e.target.value)} placeholder={`Ketik nama ${!isClickedMale ? 'ayah' : 'ibu'} baru...`} style={{ width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid #22c55e", outline: "none" }} />
                )}
              </div>
            </div>
          ) 

          : (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <input type="text" name="nama" value={formData.nama} onChange={handleChange} placeholder="Nama Lengkap" required style={{ padding: "10px", borderRadius: "6px", border: "1px solid #cbd5e1" }} />
              <select name="jenis_kelamin" value={formData.jenis_kelamin} onChange={handleChange} style={{ padding: "10px", borderRadius: "6px", border: "1px solid #cbd5e1" }}>
                <option value="L">Laki-laki (L)</option><option value="P">Perempuan (P)</option>
              </select>

              {/* TAMPILAN STATUS HUBUNGAN JIKA DIA PUNYA PASANGAN */}
              {formData.pasangan_id && (
                <div>
                   <label style={{fontSize: "12px", color: "#64748b", fontWeight: "bold"}}>Status Pernikahan:</label>
                   <select name="status_hubungan" value={formData.status_hubungan} onChange={handleChange} style={{ width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid #cbd5e1", marginTop: "5px" }}>
                     <option value="Menikah">💍 Menikah (Aktif)</option>
                     <option value="Cerai">💔 Cerai (Mantan)</option>
                   </select>
                </div>
              )}
              
              <select name="ayah_id" value={formData.ayah_id} onChange={handleChange} style={{ padding: "10px", borderRadius: "6px", border: "1px solid #cbd5e1" }}>
                <option value="">-- Pilih Ayah (Opsional) --</option>
                {flatData.filter(item => item.jenis_kelamin === 'L').map(item => <option key={item.id} value={item.id}>Ayah: {item.nama}</option>)}
              </select>
              <select name="ibu_id" value={formData.ibu_id} onChange={handleChange} style={{ padding: "10px", borderRadius: "6px", border: "1px solid #cbd5e1" }}>
                <option value="">-- Pilih Ibu (Opsional) --</option>
                {flatData.filter(item => item.jenis_kelamin === 'P').map(item => <option key={item.id} value={item.id}>Ibu: {item.nama}</option>)}
              </select>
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