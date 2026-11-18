const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");

async function generateReport(data, user) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      margin: 50,
      size: "A4",
      bufferPages: true,
    });

    const reportsDir = path.resolve(__dirname, "../../reports");
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }

    const filename = `relatorio_${Date.now()}.pdf`;
    const filepath = path.join(reportsDir, filename);
    const stream = fs.createWriteStream(filepath);

    stream.on("error", reject);

    doc.pipe(stream);

    // CABEÇALHO
    doc
      .fontSize(24)
      .font("Helvetica-Bold")
      .text("QUALITY CONTROL PRO", { align: "center" });

    doc.moveDown();

    // INFORMAÇÕES DO RELATÓRIO
    doc
      .fontSize(12)
      .font("Helvetica")
      .text(`Data: ${new Date().toLocaleDateString("pt-BR")}`, {
        align: "right",
      });

    // SEÇÃO: TEMPERATURA DE EQUIPAMENTO
    if (data.temperatureEquipment && data.temperatureEquipment.length > 0) {
      doc.addPage();
      doc
        .fontSize(18)
        .font("Helvetica-Bold")
        .text("TEMPERATURA DE EQUIPAMENTOS", { align: "center" });

      doc.moveDown();

      // Organizar em duas colunas
      data.temperatureEquipment.forEach((equip, index) => {
        const column = index % 2 === 0 ? 50 : 300;
        const pagePosition = Math.floor(index / 2);

        if (index > 0 && index % 2 === 0) {
          doc.addPage();
        }

        doc
          .fontSize(14)
          .font("Helvetica-Bold")
          .text(`Equipamento: ${equip.equipmentName}`, column, doc.y);

        doc
          .fontSize(12)
          .font("Helvetica")
          .text(`Tipo: ${equip.type}`, column, doc.y + 20);

        // ... continuar com os outros campos
      });
    }

    // RODAPÉ EM TODAS AS PÁGINAS
    const totalPages = doc.bufferedPageRange().count;

    for (let i = 0; i < totalPages; i++) {
      doc.switchToPage(i);

      // Rodapé esquerdo
      doc
        .fontSize(10)
        .text(`${user.name} - ${user.role}`, 50, doc.page.height - 50);

      // Rodapé direito
      doc.text(
        `Página ${i + 1} de ${totalPages}`,
        doc.page.width - 150,
        doc.page.height - 50
      );
    }

    doc.end();

    stream.on("finish", () => {
      resolve(filename);
    });

    stream.on("error", reject);
  });
}

module.exports = { generateReport };
