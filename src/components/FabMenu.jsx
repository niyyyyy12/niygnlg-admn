import React from "react";
import { downloadFullTree } from "../utils/downloadHelper";

// PENTING: Tambahin setIsDownloading di dalam kurung kurawal props
export default function FabMenu({ isOpen, toggleMenu, setIsDownloading }) {
  
  const handleDownload = (format) => {
    // 1. Nyalain "Saklar Gaib" biar kotak oranye ngilang dari layar
    setIsDownloading(true);

    // 2. Kasih jeda waktu 300 milidetik buat React nge-render ulang layarnya jadi bersih
    setTimeout(() => {
      
      // 3. Eksekusi fungsi download andalan lu
      downloadFullTree(format, () => {
         // 4. Ini adalah Callback (dieksekusi SETELAH download beres)
         toggleMenu(false);         // Tutup menu Fab-nya
         setIsDownloading(false);   // Matiin saklar gaibnya biar kotak oranye balik lagi!
      });

    }, 300);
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