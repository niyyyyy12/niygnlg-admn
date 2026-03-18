import jsPDF from "jspdf";

export const downloadFullTree = async (format, closeMenuCallback) => {
  if (closeMenuCallback) closeMenuCallback();
  
  const svgElement = document.querySelector(".canvas-area svg");
  if (!svgElement) return alert("Bagan belum siap!");

  const gElement = svgElement.querySelector("g");
  const bbox = gElement.getBBox();

  const cloneSvg = svgElement.cloneNode(true);
  const cloneG = cloneSvg.querySelector("g");

  // --- SOLUSI BARU: TEMPEL WARNA LANGSUNG KE ELEMEN (INLINE ATTRIBUTES) ---
  // Ini bikin Figma, Corel, dan pembuat PDF ga akan buta warna lagi!

  // 1. Bersihkan semua garis penghubung (path) dari blok hitam
  const paths = cloneSvg.querySelectorAll("path");
  paths.forEach(path => {
    path.setAttribute("fill", "none");           // KUNCI ANTI HITAM!
    path.setAttribute("stroke", "#94a3b8");      // Warna garis abu-abu
    path.setAttribute("stroke-width", "2px");    // Ketebalan garis
  });

  // 2. Warnai semua titik/lingkaran (circle)
  const circles = cloneSvg.querySelectorAll("circle");
  circles.forEach(circle => {
    circle.setAttribute("fill", "#2563eb");      // Warna biru
    circle.setAttribute("stroke", "#ffffff");    // Garis pinggir putih
    circle.setAttribute("stroke-width", "2px");
  });

  // 3. Rapihkan semua teks biar kebaca jelas
  const texts = cloneSvg.querySelectorAll("text");
  texts.forEach(text => {
    text.setAttribute("fill", "#1e293b");        // Warna teks gelap
    text.setAttribute("font-family", "Arial, sans-serif"); 
    text.removeAttribute("stroke");              // Buang efek tebal aneh di teks
  });

  // --- (KODE KE BAWAHNYA TETAP SAMA) ---

  // Padding Anti-Kepotong
  const padding = 150;
  cloneG.setAttribute("transform", `translate(${-bbox.x + padding}, ${-bbox.y + padding}) scale(1)`);
  
  const fullWidth = bbox.width + (padding * 2);
  const fullHeight = bbox.height + (padding * 2);
  cloneSvg.setAttribute("viewBox", `0 0 ${fullWidth} ${fullHeight}`);
  cloneSvg.setAttribute("width", fullWidth);
  cloneSvg.setAttribute("height", fullHeight);

  let source = new XMLSerializer().serializeToString(cloneSvg);
  if (!source.match(/^<svg[^>]+xmlns="http\:\/\/www\.w3\.org\/2000\/svg"/)) {
    source = source.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
  }

  if (format === 'svg') {
    const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "silsilah-keluarga.svg";
    link.click();
  } else {
    const canvas = document.createElement("canvas");
    const scale = 2; 
    canvas.width = fullWidth * scale;
    canvas.height = fullHeight * scale;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);

    if (format === 'pdf') {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, fullWidth, fullHeight);
    }

    const img = new Image();
    const svgBlob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);

    img.onload = () => {
      ctx.drawImage(img, 0, 0, fullWidth, fullHeight);
      const pngUrl = canvas.toDataURL("image/png", 1.0);

      if (format === 'png') {
        const link = document.createElement("a");
        link.href = pngUrl;
        link.download = "silsilah-transparan.png";
        link.click();
      } else if (format === 'pdf') {
        const pdf = new jsPDF({ 
          orientation: fullWidth > fullHeight ? 'landscape' : 'portrait', 
          unit: 'px', 
          format: [fullWidth, fullHeight] 
        });
        pdf.addImage(pngUrl, 'PNG', 0, 0, fullWidth, fullHeight);
        pdf.save('silsilah-keluarga.pdf');
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }
};