import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { supabase } from '../services/supabase';

function extrairPathBucketDocs(url) {
  if (!url || typeof url !== 'string') return null;
  const match = url.match(/\/documentos-sanitarios\/([^?]+)/i);
  if (match && match[1]) return decodeURIComponent(match[1]);
  return null;
}

// Normaliza apenas caracteres fora do WinAnsi (Latin-1), preservando acentos PT-BR, °, º, ª, ± e §
function toWinAnsi(text) {
  if (text === null || text === undefined) return '';
  return String(text)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '\u00B7')
    .replace(/\u2264/g, '<=')
    .replace(/\u2265/g, '>=')
    .replace(/\u2192/g, '->')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ');
}

function wrapText(text, font, fontSize, maxWidth) {
  const safe = toWinAnsi(text);
  const paragraphs = safe.split(/\r?\n/);
  const lines = [];
  for (const para of paragraphs) {
    const trimmed = para.trimEnd();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

async function imageBlobToJpegBytes(blob) {
  const bitmap = await createImageBitmap(blob);
  const maxDim = 1800;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width || 1, bitmap.height || 1));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const jpgBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
  const buf = await jpgBlob.arrayBuffer();
  return new Uint8Array(buf);
}

function triggerDownload(bytes, filename, mimeType) {
  const blob = new Blob([bytes], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Gera o Espelho Completo de Auditoria Sanitária em PDF real (A4),
 * consolidando todos os registros e embutindo os PDFs/imagens anexados.
 */
export async function gerarEspelhoAuditoriaPdf({
  restaurantName = 'Unidade Operacional',
  restaurantCnpj = '',
  documentos = [],
  manipuladores = [],
  extintores = [],
  manifestosMTR = [],
}) {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const PAGE_W = 595.28;
  const PAGE_H = 841.89;
  const MARGIN = 42;
  const CONTENT_W = PAGE_W - MARGIN * 2;

  let page = pdfDoc.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - MARGIN;

  const ensureSpace = (needed = 24) => {
    if (y - needed < MARGIN + 20) {
      page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      y = PAGE_H - MARGIN;
    }
  };

  const drawTextLine = (txt, size = 9.5, bold = false, color = rgb(0.1, 0.14, 0.2), indent = 0) => {
    const font = bold ? fontBold : fontRegular;
    const wrapped = wrapText(txt, font, size, CONTENT_W - indent);
    for (const line of wrapped) {
      ensureSpace(size + 5);
      page.drawText(line, {
        x: MARGIN + indent,
        y,
        size,
        font,
        color,
      });
      y -= size + 4.5;
    }
  };

  const drawSectionHeader = (title) => {
    ensureSpace(34);
    y -= 6;
    page.drawRectangle({
      x: MARGIN,
      y: y - 4,
      width: CONTENT_W,
      height: 20,
      color: rgb(0.98, 0.95, 0.9),
      borderColor: rgb(0.88, 0.72, 0.45),
      borderWidth: 0.75,
    });
    page.drawText(toWinAnsi(title), {
      x: MARGIN + 8,
      y: y + 2,
      size: 10,
      font: fontBold,
      color: rgb(0.55, 0.32, 0.02),
    });
    y -= 24;
  };

  // Cabeçalho Institucional
  page.drawRectangle({
    x: MARGIN,
    y: y - 48,
    width: CONTENT_W,
    height: 54,
    color: rgb(0.08, 0.11, 0.17),
  });
  page.drawText(toWinAnsi('QUALITYCONTROL PRO - ESPELHO DE AUDITORIA SANITÁRIA'), {
    x: MARGIN + 12,
    y: y - 16,
    size: 12,
    font: fontBold,
    color: rgb(1, 0.75, 0.28),
  });
  page.drawText(
    toWinAnsi(
      `Unidade: ${restaurantName}${restaurantCnpj ? ` | CNPJ: ${restaurantCnpj}` : ''} | Emitido em: ${new Date().toLocaleString('pt-BR')}`
    ),
    {
      x: MARGIN + 12,
      y: y - 34,
      size: 8.5,
      font: fontRegular,
      color: rgb(0.92, 0.94, 0.96),
    }
  );
  y -= 66;

  const anexosParaEmbutir = [];

  // 1. Licenças, Laudos e Alvarás Vigentes
  drawSectionHeader(`1. LICENÇAS, LAUDOS E ALVARÁS VIGENTES (${documentos.length})`);
  if (documentos.length === 0) {
    drawTextLine('Nenhum documento vigente cadastrado.', 9, false, rgb(0.45, 0.5, 0.56));
  } else {
    for (const d of documentos) {
      drawTextLine(`• ${d.titulo} (${d.orgao || '-'})`, 9.5, true);
      drawTextLine(
        `Periodicidade: ${d.periodicidade || '-'} | Emissão: ${d.dataEmissao || '-'} | Validade: ${d.dataValidade || '-'} | Anexo: ${d.arquivoNome || 'Não anexado'}`,
        8.5,
        false,
        rgb(0.3, 0.35, 0.42),
        10
      );
      if (d.arquivoUrl) {
        anexosParaEmbutir.push({ titulo: `Vigente: ${d.titulo}`, arquivoNome: d.arquivoNome, url: d.arquivoUrl });
      }
      y -= 2;
    }
  }

  // 2. Histórico Passado
  const comHistorico = documentos.filter((d) => (d.registrosPassados || []).length > 0);
  drawSectionHeader(`2. HISTÓRICO DE CICLOS ANTERIORES (${comHistorico.length} documento(s))`);
  if (comHistorico.length === 0) {
    drawTextLine('Nenhum ciclo anterior arquivado.', 9, false, rgb(0.45, 0.5, 0.56));
  } else {
    for (const d of comHistorico) {
      drawTextLine(`• ${d.titulo}`, 9.5, true);
      for (const p of d.registrosPassados) {
        drawTextLine(
          `- ${p.ciclo || p.ano || 'Ciclo anterior'}: ${p.dataEmissao || '-'} até ${p.dataValidade || '-'} (${p.arquivoNome || 'sem anexo'})`,
          8.5,
          false,
          rgb(0.3, 0.35, 0.42),
          10
        );
        if (p.arquivoUrl) {
          anexosParaEmbutir.push({
            titulo: `Histórico (${p.ciclo || 'Ciclo'}): ${d.titulo}`,
            arquivoNome: p.arquivoNome,
            url: p.arquivoUrl,
          });
        }
      }
    }
  }

  // 3. Manipuladores & ASOs
  drawSectionHeader(`3. MANIPULADORES DE ALIMENTOS & ASOS (${manipuladores.length})`);
  if (manipuladores.length === 0) {
    drawTextLine('Nenhum manipulador cadastrado.', 9, false, rgb(0.45, 0.5, 0.56));
  } else {
    for (const m of manipuladores) {
      const asos = m.asos || [];
      const asoVig = asos.find((a) => a.vigente) || asos[0];
      drawTextLine(`• ${m.nome} - ${m.cargo || ''} (${m.setor || ''})`, 9.5, true);
      drawTextLine(
        asoVig
          ? `ASO Vigente: Emissão ${asoVig.dataEmissao || '-'} | Validade ${asoVig.dataValidade || '-'} | Anexo: ${asoVig.arquivoNome || 'Não anexado'}`
          : 'ASO Vigente: Pendente',
        8.5,
        false,
        rgb(0.3, 0.35, 0.42),
        10
      );
      for (const a of asos) {
        if (a.arquivoUrl) {
          anexosParaEmbutir.push({
            titulo: `ASO: ${m.nome} (${a.vigente ? 'Vigente' : 'Anterior'})`,
            arquivoNome: a.arquivoNome,
            url: a.arquivoUrl,
          });
        }
      }
    }
  }

  // 4. Extintores de Incêndio
  drawSectionHeader(`4. EXTINTORES DE INCÊNDIO (${extintores.length})`);
  if (extintores.length === 0) {
    drawTextLine('Nenhum extintor cadastrado.', 9, false, rgb(0.45, 0.5, 0.56));
  } else {
    for (const ext of extintores) {
      drawTextLine(`• ${ext.codigo || 'EXT'} - ${ext.tipo || ''} (${ext.local || 'Unidade'})`, 9.5, true);
      drawTextLine(
        `Emissão/Recarga: ${ext.dataEmissao || '-'} | Validade Recarga Anual: ${ext.cargaValidade || '-'} | Teste Hidrostático (5 anos): ${ext.hidrostaticoValidade || '-'}`,
        8.5,
        false,
        rgb(0.3, 0.35, 0.42),
        10
      );
      if (ext.arquivoUrl) {
        anexosParaEmbutir.push({ titulo: `Extintor: ${ext.codigo}`, arquivoNome: ext.arquivoNome, url: ext.arquivoUrl });
      }
    }
  }

  // 5. Manifestos MTR / CDF
  drawSectionHeader(`5. MANIFESTOS DE TRANSPORTE DE RESÍDUOS - MTR/CDF (${manifestosMTR.length})`);
  if (manifestosMTR.length === 0) {
    drawTextLine('Nenhum MTR registrado.', 9, false, rgb(0.45, 0.5, 0.56));
  } else {
    for (const mtr of manifestosMTR) {
      drawTextLine(
        `• MTR ${mtr.numeroMTR || mtr.id || '-'} | Data: ${mtr.dataColeta || '-'} | Resíduo: ${mtr.tipoResiduo || '-'} | Destino: ${mtr.destinador || '-'}`,
        8.5,
        false
      );
      if (mtr.arquivoUrl) {
        anexosParaEmbutir.push({ titulo: `MTR ${mtr.numeroMTR || ''}`, arquivoNome: mtr.arquivoNome, url: mtr.arquivoUrl });
      }
    }
  }

  // Incorporar todos os anexos reais (PDFs e Imagens) dentro do PDF consolidado
  let anexosEmbutidos = 0;
  for (const anexo of anexosParaEmbutir) {
    try {
      let bytes = null;
      let contentType = '';

      // 1. Download autenticado direto do bucket privado (nunca expira)
      const storagePath = extrairPathBucketDocs(anexo.url);
      if (storagePath) {
        const { data: dlBlob, error: dlErr } = await supabase.storage
          .from('documentos-sanitarios')
          .download(storagePath);
        if (!dlErr && dlBlob) {
          contentType = (dlBlob.type || '').toLowerCase();
          bytes = new Uint8Array(await dlBlob.arrayBuffer());
        }
      }

      // 2. Fallback via fetch direto
      if (!bytes) {
        const resp = await fetch(anexo.url);
        if (!resp.ok) continue;
        contentType = (resp.headers.get('content-type') || '').toLowerCase();
        bytes = new Uint8Array(await resp.arrayBuffer());
      }
      const isPdf =
        contentType.includes('pdf') ||
        (anexo.arquivoNome || '').toLowerCase().endsWith('.pdf') ||
        (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46);

      if (isPdf) {
        const srcDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const copiedPages = await pdfDoc.copyPages(srcDoc, srcDoc.getPageIndices());
        copiedPages.forEach((p, idx) => {
          if (idx === 0) {
            const { width, height } = p.getSize();
            const boxH = 26;
            p.drawRectangle({
              x: 16,
              y: height - boxH - 8,
              width: width - 32,
              height: boxH,
              color: rgb(1, 0.98, 0.92),
              borderColor: rgb(0.85, 0.58, 0.14),
              borderWidth: 1,
            });
            p.drawText(
              toWinAnsi(`ANEXO DOCUMENTAL: ${anexo.titulo} — ${anexo.arquivoNome || 'documento.pdf'}`).slice(0, 95),
              {
                x: 24,
                y: height - boxH + 1,
                size: 8.5,
                font: fontBold,
                color: rgb(0.55, 0.3, 0.02),
              }
            );
          }
          pdfDoc.addPage(p);
        });
        anexosEmbutidos += 1;
      } else {
        let embeddedImg = null;
        try {
          // Converte universalmente qualquer imagem (JPG, PNG, WebP, foto de celular) via Canvas para JPEG compatível com pdf-lib
          const jpgBytes = await imageBlobToJpegBytes(new Blob([bytes], { type: contentType || 'image/jpeg' }));
          embeddedImg = await pdfDoc.embedJpg(jpgBytes);
        } catch {
          if (contentType.includes('png') || (anexo.arquivoNome || '').toLowerCase().endsWith('.png')) {
            embeddedImg = await pdfDoc.embedPng(bytes);
          } else {
            embeddedImg = await pdfDoc.embedJpg(bytes);
          }
        }

        if (embeddedImg) {
          const imgPage = pdfDoc.addPage([PAGE_W, PAGE_H]);
          const boxH = 30;
          imgPage.drawRectangle({
            x: MARGIN,
            y: PAGE_H - MARGIN - boxH,
            width: CONTENT_W,
            height: boxH,
            color: rgb(1, 0.98, 0.92),
            borderColor: rgb(0.85, 0.58, 0.14),
            borderWidth: 1,
          });
          imgPage.drawText(
            toWinAnsi(`ANEXO DOCUMENTAL: ${anexo.titulo} (${anexo.arquivoNome || 'imagem'})`).slice(0, 88),
            {
              x: MARGIN + 10,
              y: PAGE_H - MARGIN - 19,
              size: 9,
              font: fontBold,
              color: rgb(0.55, 0.3, 0.02),
            }
          );
          const maxW = CONTENT_W;
          const maxH = PAGE_H - MARGIN * 2 - boxH - 18;
          const scale = Math.min(maxW / embeddedImg.width, maxH / embeddedImg.height, 1);
          const w = embeddedImg.width * scale;
          const h = embeddedImg.height * scale;
          imgPage.drawImage(embeddedImg, {
            x: MARGIN + (maxW - w) / 2,
            y: PAGE_H - MARGIN - boxH - 14 - h,
            width: w,
            height: h,
          });
          anexosEmbutidos += 1;
        }
      }
    } catch {
      // Se um anexo específico não puder ser baixado, segue gerando o PDF completo
    }
  }

  const pdfBytes = await pdfDoc.save();
  const dataHoje = new Date().toISOString().slice(0, 10);
  triggerDownload(pdfBytes, `Espelho_Auditoria_Sanitaria_${dataHoje}.pdf`, 'application/pdf');
  return { totalPaginas: pdfDoc.getPageCount(), anexosEmbutidos };
}

/**
 * Baixa um modelo editável MBPF/POP em formato Word (.doc) estruturado em A4 com layout oficial.
 */
export function baixarModeloEditavelDoc({
  codigo,
  titulo,
  baseLegal,
  unidade = 'Unidade Operacional',
  cnpj = '',
  responsavelTecnico = 'Nutricionista Responsável Técnico (RT)',
  crn = '',
  dataRevisao = new Date().toLocaleDateString('pt-BR'),
  conteudo = '',
}) {
  const esc = (s) =>
    String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const corpoHtml = String(conteudo)
    .split(/\r?\n/)
    .map((line) => {
      const t = line.trim();
      if (!t) return '<div style="height:8px"></div>';
      if (/^\d+\.\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ]/.test(t)) {
        return `<h2 style="font-size:12pt;color:#92400e;border-bottom:1px solid #fde68a;padding-bottom:3px;margin:14px 0 6px;">${esc(t)}</h2>`;
      }
      if (t.startsWith('- ') || /^\d+º\)/.test(t)) {
        return `<p style="margin:3px 0 3px 14px;font-size:10.5pt;line-height:1.45;">${esc(t)}</p>`;
      }
      return `<p style="margin:4px 0;font-size:10.5pt;line-height:1.45;">${esc(t)}</p>`;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>${esc(titulo)}</title>
<style>
  @page {
    size: A4;
    margin: 2cm 1.8cm 2.8cm 1.8cm;
    @top-left { content: "${esc(codigo)} — ${esc(unidade)}"; font-family: Calibri, Arial, sans-serif; font-size: 8.5pt; color: #64748b; }
    @top-right { content: "Rev. ${esc(dataRevisao)}"; font-family: Calibri, Arial, sans-serif; font-size: 8.5pt; color: #64748b; }
    @bottom-center { content: element(docFooter); width: 100%; }
  }
  body { font-family: Calibri, Arial, sans-serif; color: #0f172a; margin: 0; padding: 20px; }
  .header-table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
  .header-table td, .header-table th { border: 1px solid #cbd5e1; padding: 8px 10px; font-size: 10pt; }
  .brand-cell { background: #fffbeb; font-weight: bold; color: #92400e; font-size: 11pt; }
  .meta-label { background: #f8fafc; font-weight: bold; color: #334155; width: 22%; }
  .footer-box { position: running(docFooter); width: 100%; border-collapse: collapse; margin-top: 24px; background: #fafaf9; }
  .footer-box td { border: 1px solid #cbd5e1; padding: 6px 8px; font-size: 8.5pt; vertical-align: bottom; }
  .sig-line { border-top: 1px solid #64748b; margin-top: 18px; padding-top: 3px; text-align: center; }
</style>
</head>
<body>
  <table class="header-table">
    <tr>
      <td class="brand-cell" colspan="2">${esc(codigo)} — ${esc(titulo)}</td>
    </tr>
    <tr>
      <td class="meta-label">Unidade / Razão Social</td>
      <td>${esc(unidade)}${cnpj ? ` • CNPJ: ${esc(cnpj)}` : ''}</td>
    </tr>
    <tr>
      <td class="meta-label">Base Legal Vigente</td>
      <td>${esc(baseLegal)}</td>
    </tr>
    <tr>
      <td class="meta-label">Responsável Técnico</td>
      <td>${esc(responsavelTecnico)}${crn ? ` • CRN: ${esc(crn)}` : ''} • Revisão: ${esc(dataRevisao)}</td>
    </tr>
  </table>

  ${corpoHtml}

  <table class="footer-box">
    <tr>
      <td style="width:40%">
        <span style="font-size:7.5pt;color:#64748b;font-weight:bold;">Elaborado por (RT):</span>
        <div class="sig-line"><strong>${esc(responsavelTecnico)}</strong>${crn ? ` (${esc(crn)})` : ''}</div>
      </td>
      <td style="width:40%">
        <span style="font-size:7.5pt;color:#64748b;font-weight:bold;">Aprovado por (Gestor):</span>
        <div class="sig-line"><strong>Gestor / Representante Legal</strong> — ${esc(unidade)}</div>
      </td>
      <td style="width:20%;text-align:center;vertical-align:middle;background:#fffbeb;">
        <strong style="color:#92400e;">${esc(codigo)}</strong><br/>
        <span style="font-size:7.5pt;color:#475569;">Rev. ${esc(dataRevisao)}</span>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const fileName = `${codigo.toLowerCase().replace(/[^a-z0-9]/g, '_')}_oficial.doc`;
  triggerDownload(new TextEncoder().encode(html), fileName, 'application/msword;charset=utf-8');
}

/**
 * Baixa um modelo editável MBPF/POP em formato PDF real (A4) estruturado.
 */
export async function baixarModeloEditavelPdf({
  codigo,
  titulo,
  baseLegal,
  unidade = 'Unidade Operacional',
  cnpj = '',
  responsavelTecnico = 'Nutricionista Responsável Técnico (RT)',
  crn = '',
  dataRevisao = new Date().toLocaleDateString('pt-BR'),
  conteudo = '',
}) {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const PAGE_W = 595.28;
  const PAGE_H = 841.89;
  const MARGIN = 44;
  const CONTENT_W = PAGE_W - MARGIN * 2;

  let page = pdfDoc.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - MARGIN;

  const drawRunningHeader = (p) => {
    p.drawText(toWinAnsi(`${codigo} - ${unidade}`), {
      x: MARGIN,
      y: PAGE_H - 24,
      size: 8,
      font: fontBold,
      color: rgb(0.45, 0.5, 0.56),
    });
    p.drawText(toWinAnsi(`Rev. ${dataRevisao}`), {
      x: PAGE_W - MARGIN - 65,
      y: PAGE_H - 24,
      size: 8,
      font: fontRegular,
      color: rgb(0.45, 0.5, 0.56),
    });
    p.drawLine({
      start: { x: MARGIN, y: PAGE_H - 29 },
      end: { x: PAGE_W - MARGIN, y: PAGE_H - 29 },
      thickness: 0.5,
      color: rgb(0.85, 0.88, 0.92),
    });
  };

  const ensureSpace = (needed = 22) => {
    // Reserva área fixa de rodapé institucional com assinaturas (y <= 96)
    if (y - needed < 98) {
      page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      drawRunningHeader(page);
      y = PAGE_H - MARGIN - 6;
    }
  };

  // Cabeçalho A4
  page.drawRectangle({
    x: MARGIN,
    y: y - 62,
    width: CONTENT_W,
    height: 66,
    color: rgb(0.99, 0.96, 0.91),
    borderColor: rgb(0.85, 0.65, 0.35),
    borderWidth: 1,
  });
  page.drawText(toWinAnsi(`${codigo} - ${titulo}`).slice(0, 88), {
    x: MARGIN + 10,
    y: y - 16,
    size: 11,
    font: fontBold,
    color: rgb(0.55, 0.3, 0.02),
  });
  page.drawText(toWinAnsi(`Unidade: ${unidade}${cnpj ? ` | CNPJ: ${cnpj}` : ''}`), {
    x: MARGIN + 10,
    y: y - 32,
    size: 8.5,
    font: fontRegular,
    color: rgb(0.2, 0.25, 0.32),
  });
  page.drawText(toWinAnsi(`Base Legal: ${baseLegal}`), {
    x: MARGIN + 10,
    y: y - 45,
    size: 8.5,
    font: fontRegular,
    color: rgb(0.2, 0.25, 0.32),
  });
  page.drawText(toWinAnsi(`RT: ${responsavelTecnico}${crn ? ` (CRN: ${crn})` : ''} | Revisão: ${dataRevisao}`), {
    x: MARGIN + 10,
    y: y - 57,
    size: 8.5,
    font: fontBold,
    color: rgb(0.2, 0.25, 0.32),
  });
  y -= 82;

  const lines = String(conteudo).split(/\r?\n/);
  for (const rawLine of lines) {
    const t = rawLine.trim();
    if (!t) {
      y -= 6;
      continue;
    }
    const isHeading = /^\d+\.\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ]/.test(t);
    const font = isHeading ? fontBold : fontRegular;
    const size = isHeading ? 10.5 : 9.5;
    const color = isHeading ? rgb(0.55, 0.3, 0.02) : rgb(0.12, 0.16, 0.22);
    const wrapped = wrapText(t, font, size, CONTENT_W);
    for (const wl of wrapped) {
      ensureSpace(size + 6);
      page.drawText(wl, { x: MARGIN, y, size, font, color });
      y -= size + 4.5;
    }
    if (isHeading) y -= 2;
  }

  // Rodapé institucional com assinaturas em TODAS as páginas + numeração
  const allPages = pdfDoc.getPages();
  const totalPages = allPages.length;
  const col1W = CONTENT_W * 0.4;
  const col2W = CONTENT_W * 0.4;
  const col3W = CONTENT_W * 0.2;
  const boxY = 20;
  const boxH = 62;

  allPages.forEach((p, idx) => {
    // Moldura do rodapé
    p.drawRectangle({
      x: MARGIN,
      y: boxY,
      width: CONTENT_W,
      height: boxH,
      color: rgb(0.985, 0.985, 0.98),
      borderColor: rgb(0.78, 0.82, 0.87),
      borderWidth: 0.75,
    });
    // Divisórias verticais
    p.drawLine({
      start: { x: MARGIN + col1W, y: boxY },
      end: { x: MARGIN + col1W, y: boxY + boxH },
      thickness: 0.6,
      color: rgb(0.78, 0.82, 0.87),
    });
    p.drawLine({
      start: { x: MARGIN + col1W + col2W, y: boxY },
      end: { x: MARGIN + col1W + col2W, y: boxY + boxH },
      thickness: 0.6,
      color: rgb(0.78, 0.82, 0.87),
    });

    // Coluna 1: Assinatura RT
    p.drawText(toWinAnsi('Elaborado por (Responsável Técnico):'), {
      x: MARGIN + 6,
      y: boxY + boxH - 12,
      size: 6.8,
      font: fontBold,
      color: rgb(0.45, 0.5, 0.56),
    });
    p.drawLine({
      start: { x: MARGIN + 8, y: boxY + 22 },
      end: { x: MARGIN + col1W - 8, y: boxY + 22 },
      thickness: 0.6,
      color: rgb(0.45, 0.5, 0.56),
    });
    p.drawText(toWinAnsi(`${responsavelTecnico}${crn ? ` (${crn})` : ''}`).slice(0, 38), {
      x: MARGIN + 8,
      y: boxY + 10,
      size: 7.2,
      font: fontBold,
      color: rgb(0.15, 0.2, 0.28),
    });

    // Coluna 2: Assinatura Gestor
    const col2X = MARGIN + col1W;
    p.drawText(toWinAnsi('Aprovado por (Gestor / Unidade):'), {
      x: col2X + 6,
      y: boxY + boxH - 12,
      size: 6.8,
      font: fontBold,
      color: rgb(0.45, 0.5, 0.56),
    });
    p.drawLine({
      start: { x: col2X + 8, y: boxY + 22 },
      end: { x: col2X + col2W - 8, y: boxY + 22 },
      thickness: 0.6,
      color: rgb(0.45, 0.5, 0.56),
    });
    p.drawText(toWinAnsi(`Gestor - ${unidade}`).slice(0, 38), {
      x: col2X + 8,
      y: boxY + 10,
      size: 7.2,
      font: fontBold,
      color: rgb(0.15, 0.2, 0.28),
    });

    // Coluna 3: Código, Revisão e Paginação
    const col3X = MARGIN + col1W + col2W;
    p.drawRectangle({
      x: col3X + 0.5,
      y: boxY + 0.5,
      width: col3W - 1,
      height: boxH - 1,
      color: rgb(0.99, 0.96, 0.91),
    });
    p.drawText(toWinAnsi(codigo).slice(0, 16), {
      x: col3X + 8,
      y: boxY + boxH - 18,
      size: 8.5,
      font: fontBold,
      color: rgb(0.55, 0.3, 0.02),
    });
    p.drawText(toWinAnsi(`Rev. ${dataRevisao}`), {
      x: col3X + 8,
      y: boxY + 26,
      size: 7,
      font: fontRegular,
      color: rgb(0.35, 0.4, 0.48),
    });
    p.drawText(toWinAnsi(`Página ${idx + 1} de ${totalPages}`), {
      x: col3X + 8,
      y: boxY + 11,
      size: 7.5,
      font: fontBold,
      color: rgb(0.2, 0.25, 0.32),
    });
  });

  const pdfBytes = await pdfDoc.save();
  const fileName = `${codigo.toLowerCase().replace(/[^a-z0-9]/g, '_')}_oficial.pdf`;
  triggerDownload(pdfBytes, fileName, 'application/pdf');
}
