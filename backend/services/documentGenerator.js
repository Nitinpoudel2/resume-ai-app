// services/documentGenerator.js
// Generates PDF and DOCX output files from rebuilt resume JSON or text

// ── Helper: section header with bottom border ─────────────────
function sectionHeader(title) {
  const { Paragraph, TextRun, BorderStyle } = require("docx");
  return new Paragraph({
    children: [new TextRun({ text: title, size: 22, bold: true, color: "1a3a2a", font: "Calibri" })],
    border: { bottom: { color: "1a3a2a", space: 1, value: BorderStyle.SINGLE, size: 6 } },
    spacing: { before: 200, after: 100 },
  });
}

// ── PDF Generator ─────────────────────────────────────────────
async function generatePdf(text) {
  const PDFDocument = require("pdfkit");

  let data = null;
  try { data = JSON.parse(text); } catch {}

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 55, size: "LETTER" });
    const chunks = [];
    doc.on("data", chunk => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    function section(title) {
      doc.moveDown(0.3)
         .font("Helvetica-Bold").fontSize(11).fillColor("#1a3a2a")
         .text(title);
      doc.moveTo(55, doc.y).lineTo(560, doc.y).strokeColor("#1a3a2a").lineWidth(0.8).stroke();
      doc.moveDown(0.2);
    }

    if (data && data.contact) {
      // Contact
      doc.font("Helvetica-Bold").fontSize(16).fillColor("#0f0f0e")
         .text(data.contact.name || "", { align: "center" });
      const parts = [
        data.contact.email,
        data.contact.phone,
        data.contact.location,
        data.contact.linkedin,
        data.contact.website,
      ].filter(Boolean);
      if (parts.length) {
        doc.font("Helvetica").fontSize(9).fillColor("#444444")
           .text(parts.join("  |  "), { align: "center" });
      }
      doc.moveDown(0.5);

      // Summary
      if (data.summary) {
        section("SUMMARY");
        doc.font("Helvetica").fontSize(10).fillColor("#222222").text(data.summary);
        doc.moveDown(0.3);
      }

      // Experience
      if (data.experience && data.experience.some(e => e.company || e.title)) {
        section("EXPERIENCE");
        data.experience.forEach(exp => {
          if (!exp.company && !exp.title) return;
          const date = exp.start
            ? `${exp.start} – ${exp.current ? "Present" : exp.end || ""}`
            : "";
          doc.font("Helvetica-Bold").fontSize(10).fillColor("#0f0f0e")
             .text(
               `${exp.title || ""}${exp.company ? "  —  " + exp.company : ""}`,
               { continued: !!date }
             );
          if (date) {
            doc.font("Helvetica").fontSize(9).fillColor("#666666")
               .text(date, { align: "right" });
          }
          (exp.bullets || []).filter(b => b.trim()).forEach(b => {
            doc.font("Helvetica").fontSize(9.5).fillColor("#333333")
               .text(`• ${b}`, { indent: 12 });
          });
          doc.moveDown(0.3);
        });
      }

      // Education
      if (data.education && data.education.some(e => e.school || e.degree)) {
        section("EDUCATION");
        data.education.forEach(edu => {
          if (!edu.school && !edu.degree) return;
          const deg = `${edu.degree || ""}${edu.field ? " in " + edu.field : ""}`;
          const date = edu.start && edu.end ? `${edu.start} – ${edu.end}` : edu.end || "";
          doc.font("Helvetica-Bold").fontSize(10).fillColor("#0f0f0e")
             .text(
               `${deg}${edu.school ? "  —  " + edu.school : ""}`,
               { continued: !!date }
             );
          if (date) {
            doc.font("Helvetica").fontSize(9).fillColor("#666666")
               .text(date, { align: "right" });
          }
          if (edu.gpa) {
            doc.font("Helvetica").fontSize(9.5).fillColor("#333333")
               .text(`GPA: ${edu.gpa}`);
          }
          doc.moveDown(0.3);
        });
      }

      // Skills
      if (data.skills && data.skills.some(s => s.trim())) {
        section("SKILLS");
        doc.font("Helvetica").fontSize(10).fillColor("#222222")
           .text(data.skills.filter(s => s.trim()).join("  ·  "));
        doc.moveDown(0.3);
      }

      // Additional
      if (data.additional) {
        section("ADDITIONAL INFORMATION");
        doc.font("Helvetica").fontSize(10).fillColor("#222222")
           .text(data.additional);
      }

    } else {
      // Fallback: plain text
      const lines = text.split("\n");
      const sectionRe = /^(SUMMARY|EXPERIENCE|EDUCATION|SKILLS|CERTIFICATIONS|ADDITIONAL)/i;
      lines.forEach(line => {
        const t = line.trim();
        if (!t) { doc.moveDown(0.3); return; }
        if (sectionRe.test(t)) {
          doc.moveDown(0.3).font("Helvetica-Bold").fontSize(11)
             .fillColor("#1a3a2a").text(t.toUpperCase());
          doc.moveTo(55, doc.y).lineTo(560, doc.y)
             .strokeColor("#1a3a2a").lineWidth(0.8).stroke();
          doc.moveDown(0.2);
        } else if (t.startsWith("•") || t.startsWith("-")) {
          doc.font("Helvetica").fontSize(10).fillColor("#333333")
             .text(`• ${t.replace(/^[•\-]\s*/, "")}`, { indent: 12 });
        } else {
          doc.font("Helvetica").fontSize(10).fillColor("#222222").text(t);
        }
      });
    }

    doc.end();
  });
}

// ── DOCX Generator ────────────────────────────────────────────
async function generateDocx(text) {
  const {
    Document, Packer, Paragraph, TextRun, AlignmentType, BorderStyle,
  } = require("docx");

  let data = null;
  try { data = JSON.parse(text); } catch {}

  const children = [];

  if (data && data.contact) {
    // Contact
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: data.contact.name || "", size: 28, bold: true, font: "Calibri" })],
        spacing: { after: 60 },
      })
    );

    const contactParts = [
      data.contact.email,
      data.contact.phone,
      data.contact.location,
      data.contact.linkedin,
      data.contact.website,
    ].filter(Boolean);

    if (contactParts.length) {
      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: contactParts.join("  |  "), size: 18, color: "444444", font: "Calibri" })],
          spacing: { after: 120 },
        })
      );
    }

    // Summary
    if (data.summary) {
      children.push(sectionHeader("SUMMARY"));
      children.push(new Paragraph({
        children: [new TextRun({ text: data.summary, size: 20, font: "Calibri" })],
        spacing: { after: 120 },
      }));
    }

    // Experience
    if (data.experience && data.experience.some(e => e.company || e.title)) {
      children.push(sectionHeader("EXPERIENCE"));
      data.experience.forEach(exp => {
        if (!exp.company && !exp.title) return;
        const dateStr = exp.start
          ? `${exp.start} – ${exp.current ? "Present" : exp.end || ""}`
          : "";
        children.push(new Paragraph({
          children: [
            new TextRun({ text: exp.title || "", size: 22, bold: true, font: "Calibri" }),
            new TextRun({ text: exp.company ? `  —  ${exp.company}` : "", size: 22, font: "Calibri" }),
            new TextRun({ text: dateStr ? `\t${dateStr}` : "", size: 20, color: "666666", font: "Calibri" }),
          ],
          tabStops: [{ type: "right", position: 9360 }],
          spacing: { after: 40 },
        }));
        (exp.bullets || []).filter(b => b.trim()).forEach(bullet => {
          children.push(new Paragraph({
            bullet: { level: 0 },
            children: [new TextRun({ text: bullet, size: 20, font: "Calibri" })],
            spacing: { after: 40 },
          }));
        });
        children.push(new Paragraph({ children: [new TextRun({ text: "" })], spacing: { after: 80 } }));
      });
    }

    // Education
    if (data.education && data.education.some(e => e.school || e.degree)) {
      children.push(sectionHeader("EDUCATION"));
      data.education.forEach(edu => {
        if (!edu.school && !edu.degree) return;
        const dateStr = edu.start && edu.end ? `${edu.start} – ${edu.end}` : edu.end || "";
        children.push(new Paragraph({
          children: [
            new TextRun({ text: `${edu.degree || ""}${edu.field ? " in " + edu.field : ""}`, size: 22, bold: true, font: "Calibri" }),
            new TextRun({ text: edu.school ? `  —  ${edu.school}` : "", size: 22, font: "Calibri" }),
            new TextRun({ text: dateStr ? `\t${dateStr}` : "", size: 20, color: "666666", font: "Calibri" }),
          ],
          tabStops: [{ type: "right", position: 9360 }],
          spacing: { after: 40 },
        }));
        if (edu.gpa) {
          children.push(new Paragraph({
            children: [new TextRun({ text: `GPA: ${edu.gpa}`, size: 20, font: "Calibri" })],
            spacing: { after: 80 },
          }));
        }
      });
    }

    // Skills
    if (data.skills && data.skills.some(s => s.trim())) {
      children.push(sectionHeader("SKILLS"));
      children.push(new Paragraph({
        children: [new TextRun({
          text: data.skills.filter(s => s.trim()).join("  ·  "),
          size: 20, font: "Calibri",
        })],
        spacing: { after: 120 },
      }));
    }

    // Additional
    if (data.additional) {
      children.push(sectionHeader("ADDITIONAL INFORMATION"));
      children.push(new Paragraph({
        children: [new TextRun({ text: data.additional, size: 20, font: "Calibri" })],
        spacing: { after: 80 },
      }));
    }

  } else {
    // Fallback: plain text
    const lines = text.split("\n");
    const sectionRe = /^(SUMMARY|EXPERIENCE|EDUCATION|SKILLS|PROJECTS|CERTIFICATIONS|AWARDS|OBJECTIVE|PROFILE|ADDITIONAL)/i;
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) {
        children.push(new Paragraph({ children: [new TextRun({ text: "" })] }));
        continue;
      }
      if (sectionRe.test(trimmed)) {
        children.push(sectionHeader(trimmed.toUpperCase()));
      } else if (trimmed.startsWith("•") || trimmed.startsWith("-")) {
        children.push(new Paragraph({
          bullet: { level: 0 },
          children: [new TextRun({ text: trimmed.replace(/^[•\-]\s*/, ""), size: 20, font: "Calibri" })],
        }));
      } else {
        children.push(new Paragraph({
          children: [new TextRun({ text: trimmed, size: 20, font: "Calibri" })],
        }));
      }
    }
  }

  const doc = new Document({
    sections: [{
      properties: {
        page: { margin: { top: 720, right: 900, bottom: 720, left: 900 } },
      },
      children,
    }],
  });

  return Packer.toBuffer(doc);
}

module.exports = {generatePdf, generateDocx}; 

