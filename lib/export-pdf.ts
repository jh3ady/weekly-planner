import html2canvas from "html2canvas-pro";
import { jsPDF } from "jspdf";

export async function exportToPDF(
  calendarEl: HTMLElement,
  statsEl: HTMLElement | null,
): Promise<void> {
  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 10;
  const contentWidth = pageWidth - margin * 2;

  // Title
  pdf.setFontSize(18);
  pdf.text("Weekly Planner — Semaine type", margin, margin + 8);

  // Date
  pdf.setFontSize(10);
  pdf.setTextColor(128);
  const now = new Date();
  pdf.text(
    `Exporté le ${now.toLocaleDateString("fr-FR")}`,
    margin,
    margin + 14,
  );
  pdf.setTextColor(0);

  let yOffset = margin + 20;

  // Capture calendar
  const calendarCanvas = await html2canvas(calendarEl, {
    scale: 2,
    backgroundColor: "#ffffff",
    useCORS: true,
  });
  const calendarImg = calendarCanvas.toDataURL("image/png");
  const calendarAspect = calendarCanvas.height / calendarCanvas.width;
  const calendarHeight = contentWidth * calendarAspect;

  // If calendar fits on first page
  if (yOffset + calendarHeight <= pageHeight - margin) {
    pdf.addImage(
      calendarImg,
      "PNG",
      margin,
      yOffset,
      contentWidth,
      calendarHeight,
    );
    yOffset += calendarHeight + 10;
  } else {
    // Scale to fit
    const availHeight = pageHeight - margin - yOffset;
    const scaledWidth = availHeight / calendarAspect;
    pdf.addImage(
      calendarImg,
      "PNG",
      margin,
      yOffset,
      Math.min(scaledWidth, contentWidth),
      Math.min(availHeight, calendarHeight),
    );
    yOffset = pageHeight; // will trigger new page for stats
  }

  // Capture stats if available
  if (statsEl) {
    if (yOffset + 20 > pageHeight - margin) {
      pdf.addPage();
      yOffset = margin;

      pdf.setFontSize(14);
      pdf.text("Statistiques", margin, yOffset + 6);
      yOffset += 12;
    }

    const statsCanvas = await html2canvas(statsEl, {
      scale: 2,
      backgroundColor: "#ffffff",
      useCORS: true,
    });
    const statsImg = statsCanvas.toDataURL("image/png");
    const statsAspect = statsCanvas.height / statsCanvas.width;
    const statsHeight = contentWidth * statsAspect;

    const availHeight = pageHeight - margin - yOffset;
    const finalHeight = Math.min(statsHeight, availHeight);
    const finalWidth = finalHeight / statsAspect;

    pdf.addImage(
      statsImg,
      "PNG",
      margin,
      yOffset,
      Math.min(finalWidth, contentWidth),
      finalHeight,
    );
  }

  pdf.save("weekly-planner.pdf");
}
