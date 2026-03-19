import React, { useEffect, useState } from "react";
import TreeCanvas from "./components/TreeCanvas";
import AdminSidebar from "./components/AdminSidebar";
import AdminModal from "./components/AdminModal"; 
import FabMenu from "./components/FabMenu";
import { silsilahService } from "./utils/api";

window.silsilahAPI = silsilahService;

export default function App() {
  const [treeData, setTreeData] = useState(null);
  const [flatData, setFlatData] = useState([]); 
  
  const [isSidebarOpen, setIsSidebarOpen] = useState(true); 
  const [isFabOpen, setIsFabOpen] = useState(false); 
  const [appMode, setAppMode] = useState('home'); 
  const [isDownloading, setIsDownloading] = useState(false);
  
  const [isModalOpen, setIsModalOpen] = useState(false); 
  const [modalAction, setModalAction] = useState({ type: 'add', data: null }); 
  const [popup, setPopup] = useState({ visible: false, x: 0, y: 0, nodeData: null });

  const rakitPohon = (data) => {
    const tree = [];
    const lookup = {};

    data.forEach(item => {
      lookup[item.id] = {
        ...item, name: item.nama,
        attributes: { ...item, generasi: item.generasi, status_hubungan: item.status_hubungan, isOutsider: !item.ayah_id && !item.ibu_id, spouses: [] },
        children: []
      };
    });

    const processedPairs = new Set();
    const hostMapping = {};
    const relations = [];

    data.forEach(item => {
      if (item.pasangan_id && lookup[item.pasangan_id]) {
        const p1 = lookup[item.id];
        const p2 = lookup[item.pasangan_id];
        const pairKey = p1.id < p2.id ? `${p1.id}-${p2.id}` : `${p2.id}-${p1.id}`;
        if (!processedPairs.has(pairKey)) {
          processedPairs.add(pairKey);
          relations.push({ p1, p2 });
        }
      }
    });

    const outsiderRelations = [];

    relations.forEach(({p1, p2}) => {
      if (!p1.attributes.isOutsider && p2.attributes.isOutsider) {
        p1.attributes.spouses.push({ ...p2.attributes, id: p2.id, name: p2.name, gender: p2.attributes.jenis_kelamin, isOutsider: true, status_hubungan: p2.attributes.status_hubungan });
        p2.attributes.hideFromHierarchy = true;
        hostMapping[p2.id] = p1.id; 
      } else if (p1.attributes.isOutsider && !p2.attributes.isOutsider) {
        p2.attributes.spouses.push({ ...p1.attributes, id: p1.id, name: p1.name, gender: p1.attributes.jenis_kelamin, isOutsider: true, status_hubungan: p1.attributes.status_hubungan });
        p1.attributes.hideFromHierarchy = true;
        hostMapping[p1.id] = p2.id; 
      } else if (!p1.attributes.isOutsider && !p2.attributes.isOutsider) {
        p1.attributes.spouses.push({ ...p2.attributes, id: p2.id, name: p2.name, gender: p2.attributes.jenis_kelamin, isOutsider: false, status_hubungan: p2.attributes.status_hubungan });
        p2.attributes.spouses.push({ ...p1.attributes, id: p1.id, name: p1.name, gender: p1.attributes.jenis_kelamin, isOutsider: false, status_hubungan: p1.attributes.status_hubungan });
      } else {
        outsiderRelations.push({p1, p2});
      }
    });

    outsiderRelations.forEach(({p1, p2}) => {
      let host1 = hostMapping[p1.id];
      let host2 = hostMapping[p2.id];

      if (host1 && !host2) {
        p2.attributes.hideFromHierarchy = true;
        hostMapping[p2.id] = host1;
      } else if (!host1 && host2) {
        p1.attributes.hideFromHierarchy = true;
        hostMapping[p1.id] = host2;
      } else if (!host1 && !host2) {
        let host = p1; let guest = p2;
        if (p1.attributes.jenis_kelamin === 'P' && p2.attributes.jenis_kelamin === 'L') { host = p2; guest = p1; }
        host.attributes.spouses.push({ ...guest.attributes, id: guest.id, name: guest.name, gender: guest.attributes.jenis_kelamin, isOutsider: true, status_hubungan: guest.attributes.status_hubungan });
        guest.attributes.hideFromHierarchy = true;
        hostMapping[guest.id] = host.id;
      }
    });

    const virtualNodes = {};
    const getVirtualNode = (hostId, partnerId, partnerName, hostSpouses = [], isStepChild = false) => {
      
      if (!isStepChild && (partnerName === 'unknown' || hostSpouses.length <= 1)) {
          return lookup[hostId];
      }

      const key = `${hostId}_${partnerId}`;
      if (!virtualNodes[key]) {
        let offset = 0;
        let targetSpouseId = partnerId;
        
        if (isStepChild) {
            const ids = partnerId.replace('step_', '').split('_');
            const foundSafe = hostSpouses.find(s => s.id == ids[0] || s.id == ids[1]);
            if (foundSafe) targetSpouseId = foundSafe.id;
        }

        if (hostSpouses.length > 0 && targetSpouseId !== 'unknown') {
            const pIndex = hostSpouses.findIndex(s => s.id == targetSpouseId);
            if (pIndex !== -1) {
                const totalW = hostSpouses.length * 160;
                offset = -(totalW / 2) + (pIndex * 160) + 80;
            }
        }

        const partnerSpouseData = hostSpouses.find(s => s.id == targetSpouseId);
        const isCerai = partnerSpouseData && partnerSpouseData.status_hubungan === 'Cerai';
        
        // TEKS DIKEMBALIKAN! Biar di website tetep cakep ada namanya.
        let labelJalur = isStepChild ? `🔗 ${partnerName}` : `🔗 Jalur ${partnerName} ${isCerai ? '(Mantan)' : ''}`;

        virtualNodes[key] = {
          id: key, name: labelJalur,
          attributes: { isVirtual: true, sourceXOffset: offset, isStepChild: isStepChild },
          children: []
        };
        lookup[hostId].children.push(virtualNodes[key]);
      }
      return virtualNodes[key];
    };

    data.forEach(item => {
      if (lookup[item.id].attributes.hideFromHierarchy) return;

      let ayah = item.ayah_id ? lookup[item.ayah_id] : null;
      let ibu = item.ibu_id ? lookup[item.ibu_id] : null;

      let ayahHost = ayah && ayah.attributes.hideFromHierarchy ? lookup[hostMapping[ayah.id]] : ayah;
      let ibuHost = ibu && ibu.attributes.hideFromHierarchy ? lookup[hostMapping[ibu.id]] : ibu;
      let routed = false;

      if (ayahHost && ibuHost && ayahHost.id === ibuHost.id) {
         const isAnakKandungHost = (ayah.id === ayahHost.id || ibu.id === ayahHost.id);
         if (isAnakKandungHost) {
             let partner = (ayah.id === ayahHost.id) ? ibu : ayah;
             let vNode = getVirtualNode(ayahHost.id, partner.id, partner.name, ayahHost.attributes.spouses, false);
             if (vNode.id === ayahHost.id) lookup[ayahHost.id].children.push(lookup[item.id]);
             else vNode.children.push(lookup[item.id]);
         } else {
             const stepKey = `step_${ayah.id}_${ibu.id}`;
             const stepName = `Anak Sambung (${ayah.name} & ${ibu.name})`;
             let vNode = getVirtualNode(ayahHost.id, stepKey, stepName, ayahHost.attributes.spouses, true);
             if (vNode.id === ayahHost.id) lookup[ayahHost.id].children.push(lookup[item.id]);
             else vNode.children.push(lookup[item.id]);
         }
         routed = true;
      }
      else if (!ayah && ibuHost && ibu.attributes.hideFromHierarchy) {
         let vNode = getVirtualNode(ibuHost.id, ibu.id, ibu.name, ibuHost.attributes.spouses, false);
         if (vNode.id === ibuHost.id) lookup[ibuHost.id].children.push(lookup[item.id]);
         else vNode.children.push(lookup[item.id]); routed = true;
      }
      else if (!ibu && ayahHost && ayah.attributes.hideFromHierarchy) {
         let vNode = getVirtualNode(ayahHost.id, ayah.id, ayah.name, ayahHost.attributes.spouses, false);
         if (vNode.id === ayahHost.id) lookup[ayahHost.id].children.push(lookup[item.id]);
         else vNode.children.push(lookup[item.id]); routed = true;
      }
      else if (ayahHost && !ibu) {
         let vNode = getVirtualNode(ayahHost.id, 'unknown', 'unknown', ayahHost.attributes.spouses, false);
         if (vNode.id === ayahHost.id) lookup[ayahHost.id].children.push(lookup[item.id]);
         else vNode.children.push(lookup[item.id]); routed = true;
      }
      else if (ibuHost && !ayah) {
         let vNode = getVirtualNode(ibuHost.id, 'unknown', 'unknown', ibuHost.attributes.spouses, false);
         if (vNode.id === ibuHost.id) lookup[ibuHost.id].children.push(lookup[item.id]);
         else vNode.children.push(lookup[item.id]); routed = true;
      }
      else if (ayahHost && ibuHost && ayahHost.id !== ibuHost.id) {
         let vNodeAyah = getVirtualNode(ayahHost.id, ibuHost.id, ibuHost.name, ayahHost.attributes.spouses, false);
         if (vNodeAyah.id === ayahHost.id) lookup[ayahHost.id].children.push(lookup[item.id]);
         else vNodeAyah.children.push(lookup[item.id]);

         let kloning = JSON.parse(JSON.stringify(lookup[item.id]));
         let vNodeIbu = getVirtualNode(ibuHost.id, ayahHost.id, ayahHost.name, ibuHost.attributes.spouses, false);
         if (vNodeIbu.id === ibuHost.id) lookup[ibuHost.id].children.push(kloning);
         else vNodeIbu.children.push(kloning); routed = true;
      }

      if (!routed) tree.push(lookup[item.id]);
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
      setModalAction({ type: actionType, data: popup.nodeData });
      setIsModalOpen(true);
    }
    setPopup({ ...popup, visible: false }); 
  };

  return (
    <div style={{ position: 'relative', width: "100vw", height: "100vh", overflow: "hidden" }} onClick={() => popup.visible && setPopup({...popup, visible: false})}>
      
      {/* JURUS CSS GAIB: Sembunyikan garis & kotak yang kosong HANYA saat didownload */}
      <style>{`
        .is-downloading .empty-virtual-node { display: none !important; }
        .is-downloading .empty-virtual-path { display: none !important; }
      `}</style>

      <button className="menu-toggle" onClick={() => setIsSidebarOpen(true)} style={{ zIndex: 90 }}>
        ☰ Kendali Admin
      </button>

      <AdminSidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} appMode={appMode} setAppMode={setAppMode} onOpenModalAddRoot={() => { setModalAction({ type: 'add', data: null }); setIsModalOpen(true); }} />

      <AdminModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} flatData={flatData} onRefresh={fetchData} modalAction={modalAction} setModalAction={setModalAction} />

      {/* Class "is-downloading" ini yang bakal jadi pemicu CSS gaib-nya! */}
      <div className={`canvas-area ${isDownloading ? 'is-downloading' : ''}`} style={{ width: "100%", height: "100%" }}>
        <TreeCanvas data={treeData} mode="edit" onNodeClick={handleNodeClick} />
      </div>

      {popup.visible && (
        <div onClick={(e) => e.stopPropagation()} style={{ position: 'absolute', top: popup.y + 10, left: popup.x + 10, zIndex: 100, background: 'white', padding: '10px', borderRadius: '8px', boxShadow: '0 4px 15px rgba(0,0,0,0.2)', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '5px', minWidth: '150px' }}>
          <div style={{ fontSize: '12px', fontWeight: 'bold', borderBottom: '1px solid #e2e8f0', paddingBottom: '5px', marginBottom: '5px', color: '#1e293b' }}>⚙️ Opsi: {popup.nodeData.nama}</div>
          <button onClick={() => handlePopupAction('add_child')} style={popupBtnStyle}>➕ Tambah Anak</button>
          <button onClick={() => handlePopupAction('add_spouse')} style={{...popupBtnStyle, color: '#10b981'}}>💍 Tambah Pasangan</button>
          <button onClick={() => handlePopupAction('edit')} style={popupBtnStyle}>✏️ Edit Data</button>
          <button onClick={() => handlePopupAction('hapus')} style={{...popupBtnStyle, color: '#ef4444'}}>🗑️ Hapus</button>
        </div>
      )}

      <FabMenu isOpen={isFabOpen} toggleMenu={setIsFabOpen} setIsDownloading={setIsDownloading} />
    </div>
  );
}

const popupBtnStyle = { background: 'transparent', border: 'none', textAlign: 'left', padding: '6px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold', color: '#475569' };