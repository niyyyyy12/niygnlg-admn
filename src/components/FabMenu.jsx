import React from "react";
import { downloadFullTree } from "../utils/downloadHelper";

export default function FabMenu({ isOpen, toggleMenu }) {
  
  // Fungsi bungkus biar menu otomatis nutup abis di-klik
  const handleDownload = (format) => {
    downloadFullTree(format, () => toggleMenu(false));
  };

  return (
    <div className="fab-container">
      {isOpen && (
        <div className="fab-menu">
          <button onClick={() => handleDownload('png')}>🖼️ Download PNG Full</button>
          <button onClick={() => handleDownload('svg')}>✨ Download SVG Full</button>
          <button onClick={() => handleDownload('pdf')}>📄 Download PDF Full</button>
        </div>
      )}
      <button className="fab-button" onClick={() => toggleMenu(!isOpen)}>
        {isOpen ? "✖" : "📥"}
      </button>
    </div>
  );
}