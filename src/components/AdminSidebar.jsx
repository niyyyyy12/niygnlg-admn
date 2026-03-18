import React from "react";

export default function AdminSidebar({ 
  isOpen, onClose, appMode, setAppMode, onOpenModalAddRoot 
}) {
  return (
    <div className={`sidebar ${isOpen ? "open" : ""}`} style={{ width: "320px", overflowY: "auto", display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ margin: 0 }}>Kendali Admin</h2>
        <button className="close-btn" onClick={onClose} style={{ margin: 0 }}>✖</button>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "20px" }}>
        <button 
          onClick={() => setAppMode("home")} 
          style={{ padding: "14px", fontWeight: "bold", border: "none", borderRadius: "8px", cursor: "pointer", background: appMode === "home" ? "#2563eb" : "#e2e8f0", color: appMode === "home" ? "white" : "#475569", textAlign: "left", fontSize: "15px" }}
        >🏠 Preview (Mode Bawaan)</button>
        <button 
          onClick={() => setAppMode("edit")} 
          style={{ padding: "14px", fontWeight: "bold", border: "none", borderRadius: "8px", cursor: "pointer", background: appMode === "edit" ? "#10b981" : "#e2e8f0", color: appMode === "edit" ? "white" : "#475569", textAlign: "left", fontSize: "15px" }}
        >✏️ Mode Edit Data</button>
      </div>

      <div style={{ padding: "15px", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0", color: "#475569", fontSize: "14px", marginBottom: "20px" }}>
        {appMode === "home" 
          ? "Tampilan publik. Klik kotak nama untuk buka/tutup cabang keturunan." 
          : "Klik kotak nama anggota keluarga di kanvas untuk memunculkan opsi Edit, Tambah Anak, atau Pasangan."}
      </div>

      {/* Tombol khusus di sidebar kalau mau nambah Leluhur Utama (Root) baru */}
      {appMode === "edit" && (
        <button 
          onClick={onOpenModalAddRoot} 
          style={{ padding: "14px", background: "#475569", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer", fontSize: "15px" }}
        >➕ Tambah Leluhur Baru</button>
      )}
    </div>
  );
}