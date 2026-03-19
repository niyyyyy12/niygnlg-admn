import React from "react";
import Tree from "react-d3-tree";

// Fungsi buat nggambar garisnya
const renderCustomPath = (linkData) => {
  const { source, target } = linkData;
  const sourceXOffset = target.data.attributes?.sourceXOffset || 0;
  const startX = source.x + sourceXOffset;
  const startY = source.y;
  const endX = target.x;
  const endY = target.y;

  const midY = startY + (endY - startY) / 2;
  return `M ${startX},${startY} L ${startX},${midY} L ${endX},${midY} L ${endX},${endY}`;
};

// JURUS CSS: Kasih Class ke Garis yang anaknya kosong
const getPathClass = (linkData) => {
  const target = linkData.target;
  const isVirtual = target.data.attributes?.isVirtual;
  const hasChildren = target.children && target.children.length > 0;
  
  if (isVirtual && !hasChildren) return 'empty-virtual-path'; // Target garis!
  return 'normal-path';
};

export default function TreeCanvas({ data, mode, onNodeClick }) {
  if (!data) return <div style={{ padding: '20px', textAlign: 'center' }}>Memuat silsilah...</div>;

  const renderCustomNodeElement = ({ nodeDatum, toggleNode }) => {
    if (nodeDatum.attributes?.isRoot) return <g></g>;

    if (nodeDatum.attributes?.isVirtual) {
      const isStepChild = nodeDatum.attributes?.isStepChild;
      const bgColor = isStepChild ? "#d97706" : "#475569"; 
      const rectWidth = isStepChild ? 230 : 170; 
      const rectX = -(rectWidth / 2);

      // JURUS CSS: Kasih Class ke Kotak yang anaknya kosong
      const hasChildren = nodeDatum.children && nodeDatum.children.length > 0;
      const hideClass = !hasChildren ? "empty-virtual-node" : "";

      return (
        // Tempelin hideClass di sini!
        <g className={hideClass} onClick={(e) => { e.stopPropagation(); toggleNode(); }} style={{ cursor: "pointer" }}>
          <rect x={rectX} y={-18} width={rectWidth} height={36} rx={18} fill={bgColor} stroke="#ffffff" strokeWidth="2" />
          <text style={{ fill: "#ffffff", stroke: "none" }} x="0" y="2" textAnchor="middle" alignmentBaseline="middle" fontSize="11" fontWeight="bold" fontFamily="sans-serif">
            {nodeDatum.name}
          </text>
        </g>
      );
    }

    const attr = nodeDatum.attributes || {};
    const spouses = attr.spouses || [];
    const isOutsider = !!attr.isOutsider; 
    const clipId = `clip-${attr.id || Math.random().toString(36).substr(2, 9)}`;

    const mainBg = isOutsider ? "#ffffff" : (attr.jenis_kelamin === 'L' ? "#15803d" : "#fb7185");
    const mainText = isOutsider ? "#000000" : "#ffffff";

    const pillWidth = 160;
    const pillHeight = 60;
    const radius = pillHeight / 2; 
    const spouseCount = spouses.length;
    const hostWidth = spouseCount > 1 ? spouseCount * pillWidth : pillWidth;

    const handleHostClick = (e) => {
      e.stopPropagation(); 
      if (mode === 'home') toggleNode();
      if (mode === 'edit' && onNodeClick) onNodeClick(attr, e);
    };

    const handleSpouseClick = (spouseData, e) => {
      e.stopPropagation(); 
      if (mode === 'home') toggleNode();
      if (mode === 'edit' && onNodeClick) {
        const spouseWithHost = {
          ...spouseData,
          nama: spouseData.name,
          jenis_kelamin: spouseData.gender, 
          spouses: [{
            id: attr.id, name: nodeDatum.name, status_hubungan: spouseData.status_hubungan
          }]
        };
        onNodeClick(spouseWithHost, e);
      }
    };

    return (
      <g style={{ cursor: "pointer" }}>
        <defs>
          <clipPath id={clipId}>
            <rect x={-hostWidth / 2} y={-pillHeight / 2} width={hostWidth} height={pillHeight} rx={radius} ry={radius} />
          </clipPath>
        </defs>

        <g clipPath={`url(#${clipId})`}>
          {spouseCount === 0 ? (
            <g onClick={handleHostClick}>
              <rect x={-pillWidth / 2} y={-pillHeight / 2} width={pillWidth} height={pillHeight} fill={mainBg} />
              <text style={{ fill: mainText, stroke: "none" }} x="0" y="2" textAnchor="middle" alignmentBaseline="middle" fontSize="15" fontWeight="bold" fontFamily="sans-serif">
                {nodeDatum.name}
              </text>
            </g>
          ) : (
            <>
              <g onClick={handleHostClick}>
                <rect x={-hostWidth / 2} y={-pillHeight / 2} width={hostWidth} height={pillHeight / 2} fill={mainBg} />
                <text style={{ fill: mainText, stroke: "none" }} x="0" y={-pillHeight / 4 + 2} textAnchor="middle" alignmentBaseline="middle" fontSize="15" fontWeight="bold" fontFamily="sans-serif">
                  {nodeDatum.name}
                </text>
              </g>

              {spouses.map((spouse, idx) => {
                const spOutsider = !!spouse.isOutsider;
                const isCerai = spouse.status_hubungan === 'Cerai';
                const spBg = isCerai ? "#94a3b8" : (spOutsider ? "#ffffff" : (spouse.gender === 'L' ? "#15803d" : "#fb7185"));
                const spText = isCerai ? "#ffffff" : (spOutsider ? "#000000" : "#ffffff");
                const spX = -hostWidth / 2 + (idx * pillWidth);

                return (
                  <g key={idx} onClick={(e) => handleSpouseClick(spouse, e)}>
                    <rect x={spX} y={0} width={pillWidth} height={pillHeight / 2} fill={spBg} />
                    <text style={{ fill: spText, stroke: "none" }} x={spX + pillWidth / 2} y={isCerai ? pillHeight / 4 - 4 : pillHeight / 4 + 2} textAnchor="middle" alignmentBaseline="middle" fontSize="15" fontWeight="bold" fontFamily="sans-serif">
                      {spouse.name}
                    </text>
                    {isCerai && (
                      <text style={{ fill: spText, stroke: "none", opacity: 0.8 }} x={spX + pillWidth / 2} y={pillHeight / 4 + 10} textAnchor="middle" alignmentBaseline="middle" fontSize="10" fontFamily="sans-serif">
                        (Mantan)
                      </text>
                    )}
                    {idx > 0 && <line x1={spX} y1={0} x2={spX} y2={pillHeight / 2} stroke="#000" strokeWidth="2.5" pointerEvents="none" />}
                  </g>
                );
              })}
            </>
          )}
        </g>

        <rect x={-hostWidth / 2} y={-pillHeight / 2} width={hostWidth} height={pillHeight} rx={radius} ry={radius} fill="none" stroke="#000" strokeWidth="2.5" pointerEvents="none" />
        {spouseCount > 0 && (
          <line x1={-hostWidth / 2} y1={0} x2={hostWidth / 2} y2={0} stroke="#000" strokeWidth="2.5" pointerEvents="none" />
        )}

        <g transform={`translate(${hostWidth / 2 - 30}, ${-pillHeight / 2 - 12})`} pointerEvents="none">
          <rect width="55" height="24" rx="12" fill="#fbbf24" stroke="#000" strokeWidth="2" />
          <text style={{ fill: "#000", stroke: "none" }} x="27.5" y="13" textAnchor="middle" alignmentBaseline="middle" fontSize="11" fontWeight="bold" fontFamily="sans-serif">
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
        pathFunc={renderCustomPath} 
        pathClassFunc={getPathClass} /* <-- PENTING: Jangan lupa props ini */
        translate={{ x: window.innerWidth / 2, y: 150 }} 
        renderCustomNodeElement={renderCustomNodeElement}
        nodeSize={{ x: 250, y: 190 }} 
        pathProps={{ stroke: '#1e293b', strokeWidth: '3px' }} 
      />
    </div>
  );
}