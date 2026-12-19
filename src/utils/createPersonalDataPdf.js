import { jsPDF } from "jspdf";

const DATA_SECTIONS = [
  ["Account details", "account"],
  ["Saved diet plans", "dietPlans"],
  ["Weight history", "weightHistory"],
  ["Calorie logs", "calorieLogs"],
  ["Health assessments", "healthAssessments"],
  ["Nutritionist plans", "assignedPlans"],
  ["Messages", "messages"],
  ["Consultation requests", "contactRequests"],
  ["Feedback", "feedback"],
  ["Ratings", "ratings"],
];

const hiddenFields = new Set(["_id", "__v"]);
const humanize = (value) =>
  value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

function displayValue(value) {
  if (value == null || value === "") return "Not provided";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date.toLocaleString();
  }
  return String(value);
}

export function createPersonalDataPdf(data) {
  const pdf = new jsPDF();
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = 18;

  const addPageIfNeeded = (spaceNeeded = 18) => {
    if (y > pageHeight - spaceNeeded) {
      pdf.addPage();
      y = 18;
    }
  };

  const writeLines = (value, { font = "normal", size = 9, indent = 0 } = {}) => {
    pdf.setFont("helvetica", font);
    pdf.setFontSize(size);
    const lines = pdf.splitTextToSize(
      String(value),
      contentWidth - indent,
    );
    for (const line of lines) {
      addPageIfNeeded(12);
      pdf.text(line, margin + indent, y);
      y += size * 0.48;
    }
    y += 1;
  };

  const writeRecord = (record, depth = 0) => {
    if (Array.isArray(record)) {
      if (record.length === 0) {
        writeLines("No entries recorded.", { size: 9, indent: depth * 4 });
        return;
      }
      record.forEach((item, index) => {
        if (item && typeof item === "object") {
          addPageIfNeeded(18);
          writeLines(`Entry ${index + 1}`, {
            font: "bold",
            size: 9,
            indent: depth * 4,
          });
          writeRecord(item, depth + 1);
        } else {
          writeLines(`- ${displayValue(item)}`, {
            size: 9,
            indent: depth * 4,
          });
        }
      });
      return;
    }

    if (record && typeof record === "object") {
      const fields = Object.entries(record).filter(
        ([key]) =>
          !hiddenFields.has(key) &&
          !/password|token/i.test(key) &&
          !/Id$/.test(key),
      );
      if (fields.length === 0) {
        writeLines("No details recorded.", { size: 9, indent: depth * 4 });
        return;
      }

      fields.forEach(([key, value]) => {
        if (Array.isArray(value)) {
          writeLines(humanize(key), {
            font: "bold",
            size: 9,
            indent: depth * 4,
          });
          writeRecord(value, depth + 1);
        } else if (value && typeof value === "object") {
          writeLines(humanize(key), {
            font: "bold",
            size: 9,
            indent: depth * 4,
          });
          writeRecord(value, depth + 1);
        } else {
          writeLines(`${humanize(key)}: ${displayValue(value)}`, {
            size: 9,
            indent: depth * 4,
          });
        }
      });
      return;
    }

    writeLines(displayValue(record), { size: 9, indent: depth * 4 });
  };

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(18);
  pdf.text("My Diet Planner Data", margin, y);
  y += 8;

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.text(`Exported: ${data.exportedAt || new Date().toISOString()}`, margin, y);
  y += 10;

  for (const [title, key] of DATA_SECTIONS) {
    addPageIfNeeded(30);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    pdf.text(title, margin, y);
    y += 6;
    writeRecord(data[key] ?? []);
    y += 5;
  }

  const pageCount = pdf.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.text(
      `Page ${page} of ${pageCount}`,
      pageWidth - margin,
      pageHeight - 8,
      { align: "right" },
    );
  }

  return pdf;
}
