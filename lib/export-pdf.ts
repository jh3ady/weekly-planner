import { jsPDF } from "jspdf";
import type { Category, Block, Day } from "./types";
import { DAY_LABELS, MONTHLY_MULTIPLIER, YEARLY_MULTIPLIER } from "./types";
import { computeStats, computeOccupiedHours } from "./stats";
import { computeOverlapLayout } from "./overlap-layout";

function formatHour(h: number): string {
  const hours = Math.floor(h);
  const minutes = Math.round((h - hours) * 60);
  return `${hours}h${minutes.toString().padStart(2, "0")}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return [0, 0, 0];
  return [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)];
}

function luminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

interface DonutSlice {
  value: number;
  color: string;
  label: string;
}

/**
 * Draw a donut chart in the PDF using arc approximation with bezier curves.
 */
function drawDonut(
  pdf: jsPDF,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  slices: DonutSlice[],
) {
  const total = slices.reduce((s, d) => s + d.value, 0);
  if (total === 0) return;

  let startAngle = -Math.PI / 2; // start at top

  for (const slice of slices) {
    const sweepAngle = (slice.value / total) * Math.PI * 2;
    if (sweepAngle < 0.001) continue;

    const [r, g, b] = hexToRgb(slice.color);
    pdf.setFillColor(r, g, b);

    // Draw the arc sector as a filled polygon (approximate with line segments)
    const steps = Math.max(16, Math.ceil(sweepAngle / 0.05));
    const points: [number, number][] = [];

    // Outer arc (forward)
    for (let i = 0; i <= steps; i++) {
      const angle = startAngle + (i / steps) * sweepAngle;
      points.push([cx + Math.cos(angle) * outerR, cy + Math.sin(angle) * outerR]);
    }

    // Inner arc (reverse)
    for (let i = steps; i >= 0; i--) {
      const angle = startAngle + (i / steps) * sweepAngle;
      points.push([cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR]);
    }

    // Draw filled polygon
    if (points.length > 2) {
      pdf.setDrawColor(255);
      pdf.setLineWidth(0.3);

      // jsPDF lines() expects deltas from the first point
      const [startX, startY] = points[0];
      const deltas = points.slice(1).map(([x, y]) => [x - startX, y - startY]);

      // Use triangle fan approach for filled shape
      const pathLines: number[][] = [];
      for (let i = 1; i < points.length; i++) {
        pathLines.push([points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]]);
      }

      pdf.lines(pathLines, startX, startY, [1, 1], "F", true);
    }

    startAngle += sweepAngle;
  }
}

export async function exportToPDF(
  categories: Category[],
  blocks: Block[],
): Promise<void> {
  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = 10;

  // ─── PAGE 1: Calendar ───

  pdf.setFontSize(20);
  pdf.setFont("helvetica", "bold");
  pdf.text("Weekly Planner", margin, margin + 7);
  pdf.setFontSize(10);
  pdf.setFont("helvetica", "normal");
  pdf.setTextColor(120);
  pdf.text(
    `Semaine type — Exporté le ${new Date().toLocaleDateString("fr-FR")}`,
    margin,
    margin + 13,
  );
  pdf.setTextColor(0);

  const calTop = margin + 18;
  const gutterW = 14;
  const calLeft = margin + gutterW;
  const calWidth = pageW - margin * 2 - gutterW;
  const colWidth = calWidth / 7;

  // Hour range: show all hours that have blocks, with padding
  let minHour = 24;
  let maxHour = 0;
  for (const b of blocks) {
    if (b.startHour < minHour) minHour = b.startHour;
    if (b.endHour > maxHour) maxHour = b.endHour;
  }
  if (blocks.length === 0) {
    minHour = 6;
    maxHour = 22;
  }
  minHour = Math.max(0, Math.floor(minHour) - 1);
  maxHour = Math.min(24, Math.ceil(maxHour) + 1);

  const totalHours = maxHour - minHour;
  const availHeight = pageH - calTop - margin;
  const hourH = Math.min(availHeight / totalHours, 8);
  const calHeight = totalHours * hourH;

  // Day headers
  pdf.setFontSize(9);
  pdf.setFont("helvetica", "bold");
  for (let d = 0; d < 7; d++) {
    const x = calLeft + d * colWidth;
    pdf.setFillColor(245, 245, 245);
    pdf.rect(x, calTop, colWidth, 6, "F");
    pdf.setDrawColor(220);
    pdf.rect(x, calTop, colWidth, 6, "S");
    pdf.setTextColor(60);
    pdf.text(DAY_LABELS[d], x + colWidth / 2, calTop + 4.2, { align: "center" });
  }
  pdf.setTextColor(0);
  pdf.setFont("helvetica", "normal");

  const gridTop = calTop + 6;

  // Hour lines and labels
  pdf.setFontSize(7);
  pdf.setDrawColor(230);
  for (let h = 0; h <= totalHours; h++) {
    const y = gridTop + h * hourH;
    pdf.setDrawColor(230);
    pdf.line(calLeft, y, calLeft + calWidth, y);
    if (h < totalHours) {
      pdf.setTextColor(150);
      pdf.text(formatHour(minHour + h), margin, y + hourH / 2 + 1);
    }
  }

  // Column borders
  pdf.setDrawColor(220);
  for (let d = 0; d <= 7; d++) {
    const x = calLeft + d * colWidth;
    pdf.line(x, gridTop, x, gridTop + calHeight);
  }

  // Draw blocks per day
  for (let d = 0; d < 7; d++) {
    const dayBlocks = blocks.filter((bl) => bl.day === (d as Day));
    const layout = computeOverlapLayout(dayBlocks);
    const colX = calLeft + d * colWidth;

    for (const block of dayBlocks) {
      const cat = categories.find((c) => c.id === block.categoryId);
      if (!cat) continue;

      const layoutInfo = layout.get(block.id);
      const col = layoutInfo?.column ?? 0;
      const totalCols = layoutInfo?.totalColumns ?? 1;

      const blockW = (colWidth - 1) / totalCols;
      const blockX = colX + 0.5 + col * blockW;
      const blockY = gridTop + (block.startHour - minHour) * hourH;
      const blockH = (block.endHour - block.startHour) * hourH;

      const [r, g, b] = hexToRgb(cat.color);
      pdf.setFillColor(r, g, b);
      pdf.roundedRect(blockX, blockY + 0.3, blockW - 0.5, blockH - 0.6, 1, 1, "F");

      const lum = luminance(r, g, b);
      pdf.setTextColor(lum > 0.4 ? 30 : 255);

      if (blockH >= 3) {
        pdf.setFontSize(6);
        pdf.setFont("helvetica", "bold");
        const label = cat.name;
        const maxTextW = blockW - 2;
        const truncated =
          pdf.getTextWidth(label) > maxTextW
            ? label.substring(0, Math.floor(maxTextW / pdf.getTextWidth("A"))) + "…"
            : label;
        pdf.text(truncated, blockX + 1, blockY + 2.8);

        if (blockH >= 5.5) {
          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(5);
          pdf.text(
            `${formatHour(block.startHour)} — ${formatHour(block.endHour)}`,
            blockX + 1,
            blockY + 5,
          );
        }
      }
    }
  }

  pdf.setTextColor(0);

  // ─── PAGE 2: Statistics ───

  pdf.addPage();

  const stats = computeStats(categories, blocks);
  const HOURS_PER_WEEK = 168;
  const totalWeekly = stats.reduce((sum, s) => sum + s.weeklyHours, 0);
  const occupiedWeekly = computeOccupiedHours(blocks);
  const unallocatedWeekly = HOURS_PER_WEEK - occupiedWeekly;

  pdf.setFontSize(18);
  pdf.setFont("helvetica", "bold");
  pdf.text("Statistiques", margin, margin + 7);
  pdf.setFontSize(10);
  pdf.setFont("helvetica", "normal");
  pdf.setTextColor(120);
  pdf.text("Répartition du temps par catégorie", margin, margin + 13);
  pdf.setTextColor(0);

  // Donut chart
  const donutSlices: DonutSlice[] = stats.map((s) => ({
    value: s.weeklyHours,
    color: s.color,
    label: s.name,
  }));
  if (unallocatedWeekly > 0) {
    donutSlices.push({ value: unallocatedWeekly, color: "#E5E7EB", label: "Non alloué" });
  }

  const donutCx = pageW / 2;
  const donutCy = margin + 38;
  const donutOuterR = 18;
  const donutInnerR = 10;

  drawDonut(pdf, donutCx, donutCy, donutOuterR, donutInnerR, donutSlices);

  // Legend next to donut
  const legendX = donutCx + donutOuterR + 8;
  let legendY = donutCy - (donutSlices.length * 4.5) / 2;
  pdf.setFontSize(6.5);
  for (const slice of donutSlices) {
    const [r, g, b] = hexToRgb(slice.color);
    pdf.setFillColor(r, g, b);
    pdf.circle(legendX, legendY + 1, 1.2, "F");
    pdf.setTextColor(60);
    pdf.setFont("helvetica", "normal");
    pdf.text(slice.label, legendX + 3, legendY + 2);
    legendY += 4.5;
  }

  const scopes: { label: string; multiplier: number }[] = [
    { label: "Semaine", multiplier: 1 },
    { label: "Mois (x4.33)", multiplier: MONTHLY_MULTIPLIER },
    { label: "Année (x52)", multiplier: YEARLY_MULTIPLIER },
  ];

  const tableW = (pageW - margin * 2 - 20) / 3;
  const tableStartY = donutCy + donutOuterR + 10;

  for (let t = 0; t < scopes.length; t++) {
    const scope = scopes[t];
    const tableX = margin + t * (tableW + 10);
    let y = tableStartY;

    // Table title
    pdf.setFontSize(12);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(0);
    pdf.text(scope.label, tableX, y);
    y += 6;

    // Header row
    pdf.setFillColor(245, 245, 245);
    pdf.rect(tableX, y, tableW, 6, "F");
    pdf.setDrawColor(220);
    pdf.rect(tableX, y, tableW, 6, "S");
    pdf.setFontSize(7);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(80);
    pdf.text("Catégorie", tableX + 2, y + 4);
    pdf.text("Heures", tableX + tableW - 30, y + 4);
    pdf.text("%", tableX + tableW - 8, y + 4);
    y += 6;
    pdf.setTextColor(0);

    // Category rows
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);

    for (let i = 0; i < stats.length; i++) {
      const s = stats[i];
      const rowH = 5.5;
      const [r, g, b] = hexToRgb(s.color);

      if (i % 2 === 0) {
        pdf.setFillColor(252, 252, 252);
        pdf.rect(tableX, y, tableW, rowH, "F");
      }
      pdf.setDrawColor(240);
      pdf.line(tableX, y + rowH, tableX + tableW, y + rowH);

      // Color dot
      pdf.setFillColor(r, g, b);
      pdf.circle(tableX + 4, y + rowH / 2, 1.5, "F");

      // Name
      pdf.setTextColor(30);
      pdf.text(s.name, tableX + 8, y + 3.8);

      // Hours
      const hours = s.weeklyHours * scope.multiplier;
      pdf.setTextColor(80);
      pdf.text(hours.toFixed(1) + "h", tableX + tableW - 30, y + 3.8);

      // Percentage (relative to total effort, not 168h)
      const pct = totalWeekly > 0 ? (s.weeklyHours / totalWeekly) * 100 : 0;
      pdf.text(pct.toFixed(1) + "%", tableX + tableW - 8, y + 3.8);

      y += rowH;
    }

    // Unallocated row
    if (unallocatedWeekly > 0) {
      const rowH = 5.5;
      pdf.setFillColor(248, 248, 248);
      pdf.rect(tableX, y, tableW, rowH, "F");
      pdf.setDrawColor(240);
      pdf.line(tableX, y + rowH, tableX + tableW, y + rowH);

      pdf.setFillColor(229, 231, 235);
      pdf.circle(tableX + 4, y + rowH / 2, 1.5, "F");

      pdf.setTextColor(140);
      pdf.setFont("helvetica", "italic");
      pdf.text("Non alloué", tableX + 8, y + 3.8);

      const uHours = unallocatedWeekly * scope.multiplier;
      pdf.text(uHours.toFixed(1) + "h", tableX + tableW - 30, y + 3.8);
      const uPct = (unallocatedWeekly / HOURS_PER_WEEK) * 100;
      pdf.text(uPct.toFixed(1) + "%", tableX + tableW - 8, y + 3.8);

      y += rowH;
      pdf.setFont("helvetica", "normal");
    }

    // Total row
    const totalH = 6;
    pdf.setFillColor(240, 240, 240);
    pdf.rect(tableX, y, tableW, totalH, "F");
    pdf.setDrawColor(200);
    pdf.rect(tableX, y, tableW, totalH, "S");

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(7);
    pdf.setTextColor(30);
    pdf.text("Total effort", tableX + 2, y + 4);

    const effortHours = totalWeekly * scope.multiplier;
    pdf.text(effortHours.toFixed(1) + "h", tableX + tableW - 30, y + 4);
    pdf.text("100%", tableX + tableW - 8, y + 4);

    y += totalH + 4;

    // Summary line
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(6.5);
    pdf.setTextColor(100);
    const occupiedPct = (occupiedWeekly / HOURS_PER_WEEK) * 100;
    const freePct = (unallocatedWeekly / HOURS_PER_WEEK) * 100;
    pdf.text(
      `Occupé : ${(occupiedWeekly * scope.multiplier).toFixed(1)}h (${occupiedPct.toFixed(1)}%)  —  Libre : ${(unallocatedWeekly * scope.multiplier).toFixed(1)}h (${freePct.toFixed(1)}%)`,
      tableX,
      y,
    );
  }

  pdf.setTextColor(0);
  pdf.save("weekly-planner.pdf");
}
