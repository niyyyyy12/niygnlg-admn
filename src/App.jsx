import React, { useEffect, useState } from "react";
import TreeCanvas from "./components/TreeCanvas";
import AdminSidebar from "./components/AdminSidebar";
import AdminModal from "./components/AdminModal"; // <-- Komponen Modal Form Baru
import FabMenu from "./components/FabMenu";
import { silsilahService } from "./utils/api";

window.silsilahAPI = silsilahService;

export default function App() {
  const [treeData, setTreeData] = useState(null);
  const [flatData, setFlatData] = useState([]); 
  
  // --- STATE NAVIGASI & MODE ---
  const [isSidebarOpen, setIsSidebarOpen] = useState(true); 
  const [isFabOpen, setIsFabOpen] = useState(false); 
  const [appMode, setAppMode] = useState('home'); 
  
  // --- STATE MODAL & POPUP KANVAS ---
  const [isModalOpen, setIsModalOpen] = useState(false); 
  const [modalAction, setModalAction] = useState({ type: 'add', data: null }); 
  const [popup, setPopup] = useState({ visible: false, x: 0, y: 0, nodeData: null });

  // --- FUNGSI RAKIT POHON (SUPPORT POLIGAMI, NIKAH SEPUPU & GENERASI) ---
  const rakitPohon = (data) => {
    const tree = [];
    const lookup = {};

    // 1. Inisialisasi Data Dasar
    data.forEach(item => {
      lookup[item.id] = {
        ...item, name: item.nama, 
        attributes: { 
          ...item,
          generasi: item.generasi, // Wajib dikirim biar badge emas bisa baca
          isOutsider: !item.ayah_id && !item.ibu_id, 
          spouses: [] 
        },
        children: []
      };
    });

    // 2. Pasangin Suami & Istri
    const processedPairs = new Set();
    data.forEach(item => {
      if (item.pasangan_id && lookup[item.pasangan_id]) {
        const p1 = lookup[item.id];
        const p2 = lookup[item.pasangan_id];

        const pairKey = p1.id < p2.id ? `${p1.id}-${p2.id}` : `${p2.id}-${p1.id}`;
        if (processedPairs.has(pairKey)) return;
        processedPairs.add(pairKey);

        // A. Orang Luar numpang ke Keluarga
        if (!p1.attributes.isOutsider && p2.attributes.isOutsider) {
          p1.attributes.spouses.push({ id: p2.id, name: p2.name, gender: p2.attributes.jenis_kelamin, isOutsider: true });
          p2.attributes.hideFromHierarchy = true; 
        } 
        else if (p1.attributes.isOutsider && !p2.attributes.isOutsider) {
          p2.attributes.spouses.push({ id: p1.id, name: p1.name, gender: p1.attributes.jenis_kelamin, isOutsider: true });
          p1.attributes.hideFromHierarchy = true; 
        }
        // B. Sesama Keluarga (Nikah Sepupu) -> Dua-duanya tetap ada
        else if (!p1.attributes.isOutsider && !p2.attributes.isOutsider) {
          p1.attributes.spouses.push({ id: p2.id, name: p2.name, gender: p2.attributes.jenis_kelamin, isOutsider: false });
          p2.attributes.spouses.push({ id: p1.id, name: p1.name, gender: p1.attributes.jenis_kelamin, isOutsider: false });
        }
        // C. Dua-duanya orang luar (Leluhur)
        else {
          p1.attributes.spouses.push({ id: p2.id, name: p2.name, gender: p2.attributes.jenis_kelamin, isOutsider: true });
          p2.attributes.hideFromHierarchy = true;
        }
      }
    });

    // 3. Susun Hirarki (Tarik Garis)
    data.forEach(item => {
      if (lookup[item.id].attributes.hideFromHierarchy) return;

      let punyaAyah = item.ayah_id && lookup[item.ayah_id];
      let punyaIbu = item.ibu_id && lookup[item.ibu_id];

      if (punyaAyah) lookup[item.ayah_id].children.push(lookup[item.id]);

      if (punyaIbu) {
        if (punyaAyah) {
          // Kloning anak buat kasus sepupu (muncul di bapak & ibu)
          const kloning = JSON.parse(JSON.stringify(lookup[item.id]));
          lookup[item.ibu_id].children.push(kloning);
        } else {
          lookup[item.ibu_id].children.push(lookup[item.id]);
        }
      }

      // Jadi Root kalau ga punya ortu
      if (!punyaAyah && !punyaIbu) tree.push(lookup[item.id]);
    });

    return { name: "Root", attributes: { isRoot: true }, children: tree };
  };

  const fetchData = async () => {
    try {
      const response = await silsilahService.getFlatData();
      setFlatData(response.data); 
      setTreeData(rakitPohon(response.data)); 
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchData(); }, []);

  // --- LOGIKA KLIK KANVAS ---
  const handleNodeClick = (nodeAttr, evt) => {
    if (nodeAttr.isRoot) return;
    setPopup({ visible: true, x: evt.clientX, y: evt.clientY, nodeData: nodeAttr });
  };

  const handlePopupAction = async (actionType) => {
    if (actionType === 'hapus') {
      if (window.confirm(`Yakin mau hapus ${popup.nodeData.nama}?`)) {
        try { 
          await silsilahService.hapusData(popup.nodeData.id); 
          alert('Berhasil dihapus!'); fetchData(); 
        } 
        catch (err) { alert('Gagal Hapus: ' + (err.response?.data?.error || err.message)); }
      }
    } else {
      // Buka Modal Form
      setModalAction({ type: actionType, data: popup.nodeData });
      setIsModalOpen(true);
    }
    setPopup({ ...popup, visible: false }); 
  };

  return (
    <div style={{ position: 'relative', width: "100vw", height: "100vh", overflow: "hidden" }} onClick={() => popup.visible && setPopup({...popup, visible: false})}>
      
      {/* Tombol Buka Sidebar Navigasi */}
      <button className="menu-toggle" onClick={() => setIsSidebarOpen(true)} style={{ zIndex: 90 }}>
        ☰ Kendali Admin
      </button>

      {/* 1. KOMPONEN SIDEBAR (Hanya Navigasi) */}
      <AdminSidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
        appMode={appMode} 
        setAppMode={setAppMode} 
        onOpenModalAddRoot={() => { 
          setModalAction({ type: 'add', data: null }); 
          setIsModalOpen(true); 
        }}
      />

      {/* 2. KOMPONEN MODAL (Formulir Popup Melayang) */}
      <AdminModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        flatData={flatData} 
        onRefresh={fetchData} 
        modalAction={modalAction} 
        setModalAction={setModalAction}
      />

      {/* 3. KANVAS SILSILAH */}
      <div className="canvas-area" style={{ width: "100%", height: "100%" }}>
        <TreeCanvas data={treeData} mode={appMode} onNodeClick={handleNodeClick} />
      </div>

      {/* 4. POPUP MENU SAAT NAMA DI-KLIK */}
      {popup.visible && (
        <div onClick={(e) => e.stopPropagation()} style={{ position: 'absolute', top: popup.y + 10, left: popup.x + 10, zIndex: 100, background: 'white', padding: '10px', borderRadius: '8px', boxShadow: '0 4px 15px rgba(0,0,0,0.2)', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '5px', minWidth: '150px' }}>
          <div style={{ fontSize: '12px', fontWeight: 'bold', borderBottom: '1px solid #e2e8f0', paddingBottom: '5px', marginBottom: '5px', color: '#1e293b' }}>⚙️ Opsi: {popup.nodeData.nama}</div>
          <button onClick={() => handlePopupAction('add_child')} style={popupBtnStyle}>➕ Tambah Anak</button>
          <button onClick={() => handlePopupAction('add_spouse')} style={{...popupBtnStyle, color: '#10b981'}}>💍 Tambah Pasangan</button>
          <button onClick={() => handlePopupAction('edit')} style={popupBtnStyle}>✏️ Edit Data</button>
          <button onClick={() => handlePopupAction('hapus')} style={{...popupBtnStyle, color: '#ef4444'}}>🗑️ Hapus</button>
        </div>
      )}

      {/* 5. TOMBOL DOWNLOAD */}
      {appMode === "home" && <FabMenu isOpen={isFabOpen} toggleMenu={setIsFabOpen} />}
    </div>
  );
}

const popupBtnStyle = { background: 'transparent', border: 'none', textAlign: 'left', padding: '6px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold', color: '#475569' };