import React from "react";
import Tree from "react-d3-tree";

export default function TreeCanvas({ data, mode, onNodeClick }) {
  if (!data) return <div style={{ padding: '20px', textAlign: 'center' }}>Memuat silsilah...</div>;

  // --- KOMPONEN PELUKIS PIL (KAPSUL) ---
  const renderCustomNodeElement = ({ nodeDatum, toggleNode }) => {
    // Sembunyikan titik pusat bayangan (Root asli)
    if (nodeDatum.attributes?.isRoot) return <g></g>;

    const attr = nodeDatum.attributes || {};
    const spouses = attr.spouses || [];
    const isOutsider = !!attr.isOutsider; 
    const clipId = `clip-${attr.id || Math.random().toString(36).substr(2, 9)}`;

    // --- LOGIKA WARNA ---
    const getBgColor = (gender, outsider) => {
      if (outsider) return "#ffffff"; // Putih (Orang Luar)
      return gender === 'L' ? "#15803d" : "#fb7185"; // Hijau (Laki), Pink (Cewek)
    };
    
    const getTextColor = (outsider) => {
      return outsider ? "#000000" : "#ffffff"; // Putih=Hitam, Warna=Putih
    };

    const mainBg = getBgColor(attr.jenis_kelamin, isOutsider);
    const mainText = getTextColor(isOutsider);

    // --- DIMENSI PIL ---
    const pillWidth = 160;
    const pillHeight = 60;
    const radius = pillHeight / 2; 
    const spouseCount = spouses.length;
    
    // Kalau istri/suami lebih dari 1, pil bagian atas ikut melar
    const hostWidth = spouseCount > 1 ? spouseCount * pillWidth : pillWidth;

    const handleNodeAction = (e) => {
      if (mode === 'home') toggleNode();
      if (mode === 'edit' && onNodeClick) onNodeClick(attr, e);
    };

    return (
      <g onClick={handleNodeAction} style={{ cursor: "pointer" }}>
        
        {/* 1. CETAKAN PEMOTONG (Bikin bentuk kapsul melengkung) */}
        <defs>
          <clipPath id={clipId}>
            <rect x={-hostWidth / 2} y={-pillHeight / 2} width={hostWidth} height={pillHeight} rx={radius} ry={radius} />
          </clipPath>
        </defs>

        {/* 2. ISI WARNA PIL */}
        <g clipPath={`url(#${clipId})`}>
          {spouseCount === 0 ? (
            // SKENARIO A: JOMBLO (1 Warna Full)
            <>
              <rect x={-pillWidth / 2} y={-pillHeight / 2} width={pillWidth} height={pillHeight} fill={mainBg} />
              <text 
                style={{ fill: mainText, stroke: "none" }} 
                x="0" y="2" textAnchor="middle" alignmentBaseline="middle" fontSize="15" fontWeight="bold" fontFamily="sans-serif"
              >
                {nodeDatum.name}
              </text>
            </>
          ) : (
            // SKENARIO B: MENIKAH (Belah Atas Bawah)
            <>
              {/* Bagian Atas (Tuan Rumah) */}
              <rect x={-hostWidth / 2} y={-pillHeight / 2} width={hostWidth} height={pillHeight / 2} fill={mainBg} />
              <text 
                style={{ fill: mainText, stroke: "none" }} 
                x="0" y={-pillHeight / 4 + 2} textAnchor="middle" alignmentBaseline="middle" fontSize="15" fontWeight="bold" fontFamily="sans-serif"
              >
                {nodeDatum.name}
              </text>

              {/* Bagian Bawah (Pasangan) */}
              {spouses.map((spouse, idx) => {
                const spOutsider = !!spouse.isOutsider;
                const spBg = getBgColor(spouse.gender, spOutsider);
                const spText = getTextColor(spOutsider);
                const spX = -hostWidth / 2 + (idx * pillWidth);

                return (
                  <g key={idx}>
                    <rect x={spX} y={0} width={pillWidth} height={pillHeight / 2} fill={spBg} />
                    <text 
                      style={{ fill: spText, stroke: "none" }} 
                      x={spX + pillWidth / 2} y={pillHeight / 4 + 2} textAnchor="middle" alignmentBaseline="middle" fontSize="15" fontWeight="bold" fontFamily="sans-serif"
                    >
                      {spouse.name}
                    </text>
                    {/* Garis pemisah vertikal kalau poligami */}
                    {idx > 0 && <line x1={spX} y1={0} x2={spX} y2={pillHeight / 2} stroke="#000" strokeWidth="2.5" />}
                  </g>
                );
              })}
            </>
          )}
        </g>

        {/* 3. GARIS TEPI (Stroke hitam luar kapsul) */}
        <rect x={-hostWidth / 2} y={-pillHeight / 2} width={hostWidth} height={pillHeight} rx={radius} ry={radius} fill="none" stroke="#000" strokeWidth="2.5" />
        
        {/* Garis Belah Tengah Hitam (Kalau Menikah) */}
        {spouseCount > 0 && (
          <line x1={-hostWidth / 2} y1={0} x2={hostWidth / 2} y2={0} stroke="#000" strokeWidth="2.5" />
        )}

        {/* ========================================================= */}
        {/* 4. BADGE GENERASI (Muncul di pojok kanan atas)            */}
        {/* ========================================================= */}
        <g transform={`translate(${hostWidth / 2 - 30}, ${-pillHeight / 2 - 12})`}>
          {/* Background Emas Badge */}
          <rect width="55" height="24" rx="12" fill="#fbbf24" stroke="#000" strokeWidth="2" />
          {/* Teks Generasi */}
          <text 
            style={{ fill: "#000", stroke: "none" }} 
            x="27.5" y="13" textAnchor="middle" alignmentBaseline="middle" fontSize="11" fontWeight="bold" fontFamily="sans-serif"
          >
            Gen {attr.generasi || 0}
          </text>
        </g>
        
      </g>
    );
  };

  return (
    <div style={{ width: "100%", height: "100%" }}>
      <Tree 
        data={data} 
        orientation="vertical" 
        pathFunc="step" 
        translate={{ x: window.innerWidth / 2, y: 150 }} // Diturunin dikit Y-nya biar badge Gen 0 ga kepotong atas
        renderCustomNodeElement={renderCustomNodeElement}
        nodeSize={{ x: 220, y: 160 }} // Jarak vertikal dijauhin dikit ngasih ruang buat badge
        pathProps={{ stroke: '#1e293b', strokeWidth: '3px' }} 
      />
    </div>
  );
}