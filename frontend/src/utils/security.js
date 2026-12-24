/**
 * Security & Sanitization Utilities - Quality Control Pro
 * Proteção de Borda & Cliente contra XSS, Injeção e Validação de Uploads Sanitários
 */

import { supabase } from '../services/supabase';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ALLOWED_CATEGORIES = new Set([
  'geral',
  'frio-manha',
  'frio-tarde',
  'quente',
  'buffet',
  'oleo',
  'hortifruti',
  'recebimento',
  'calibracao',
  'auditoria',
  'documentos',
]);

/**
 * Sanitiza strings de entrada livre (ações corretivas, observações, motivos)
 * Previne ataques de XSS sem quebrar acentuação em PT-BR.
 */
export function sanitizeText(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/[<>]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/data\s*:\s*text\/html/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .trim();
}

export function isValidUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

/**
 * Retorna YYYY-MM-DD no fuso horário local (evita virada antecipada em UTC após 21h BRT).
 */
export function getDataLocalYYYYMMDD(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Verifica magic bytes reais de JPEG, PNG e WebP no cabeçalho binário do arquivo.
 */
async function hasValidImageMagicBytes(file) {
  try {
    const buffer = await file.slice(0, 12).arrayBuffer();
    const bytes = new Uint8Array(buffer);
    if (bytes.length < 12) return false;

    // JPEG: FF D8 FF
    const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    const isPng =
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a;
    // WebP: RIFF....WEBP
    const isWebp =
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50;

    return isJpeg || isPng || isWebp;
  } catch {
    return false;
  }
}

/**
 * Validação rigorosa de arquivos antes da compressão e do envio (AppSec & Storage Security).
 */
export async function validateImageFile(file, maxBytes = 25 * 1024 * 1024) {
  if (!file || typeof file.name !== 'string') {
    return { valid: false, error: 'Nenhum arquivo válido selecionado.' };
  }

  if (file.size <= 0 || file.size > maxBytes) {
    return {
      valid: false,
      error: `O arquivo deve ter até ${Math.round(maxBytes / 1024 / 1024)}MB.`,
    };
  }

  const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!file.type || !allowedMimeTypes.includes(file.type.toLowerCase())) {
    return {
      valid: false,
      error: 'Formato inválido. Apenas imagens JPEG, PNG ou WebP são permitidas.',
    };
  }

  if (!/\.(jpe?g|png|webp)$/i.test(file.name)) {
    return {
      valid: false,
      error: 'Extensão de arquivo suspeita ou incompatível.',
    };
  }

  const magicOk = await hasValidImageMagicBytes(file);
  if (!magicOk) {
    return {
      valid: false,
      error: 'O conteúdo binário do arquivo não corresponde a uma imagem JPEG, PNG ou WebP válida.',
    };
  }

  return { valid: true };
}

/**
 * Upload seguro de evidências sanitárias para o Supabase Storage (bucket privado).
 * Retorna path persistível e URL assinada temporária para exibição autenticada.
 */
export async function uploadSanitaryEvidence(file, restauranteId, categoria = 'geral') {
  if (!isValidUuid(restauranteId)) {
    throw new Error('Identificador de unidade inválido para envio de evidência.');
  }

  const validation = await validateImageFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const { data: sessionData } = await supabase.auth.getUser();
  if (!sessionData?.user) {
    throw new Error('Sessão expirada. Faça login novamente para enviar fotos.');
  }

  const safeCategory = ALLOWED_CATEGORIES.has(categoria) ? categoria : 'geral';
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const uniqueId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.floor(Math.random() * 1e9)}`;

  const extMatch = file.name.match(/\.(jpe?g|png|webp)$/i);
  const ext = extMatch ? extMatch[1].toLowerCase() : 'webp';
  const filePath = `${restauranteId}/${year}/${month}/${safeCategory}-${uniqueId}.${ext}`;

  const { data, error } = await supabase.storage
    .from('evidencias-sanitarias')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    console.error('Erro no upload de evidência sanitária:', error);
    throw new Error('Falha ao registrar foto no armazenamento seguro.');
  }

  const { data: signedData, error: signedError } = await supabase.storage
    .from('evidencias-sanitarias')
    .createSignedUrl(data.path, 60 * 60 * 24);

  if (signedError || !signedData?.signedUrl) {
    return {
      path: data.path,
      publicUrl: data.path,
    };
  }

  return {
    path: data.path,
    publicUrl: signedData.signedUrl,
  };
}

const EVIDENCE_BUCKET = 'evidencias-sanitarias';

/**
 * Extrai o caminho do objeto no bucket de evidências a partir de um valor salvo
 * (aceita caminho puro ou URL assinada/pública antiga, que expira em 24h).
 */
export function extrairPathEvidencia(valor) {
  if (!valor || typeof valor !== 'string') return null;
  if (valor.startsWith('blob:') || valor.startsWith('data:')) return null;
  const m = valor.match(/\/object\/(?:sign|public|authenticated)\/evidencias-sanitarias\/([^?#]+)/);
  if (m) {
    try {
      return decodeURIComponent(m[1]);
    } catch {
      return m[1];
    }
  }
  if (/^https?:\/\//i.test(valor)) return null;
  return valor.replace(/^\/+/, '');
}

/**
 * Renova as URLs assinadas das fotos de evidência de uma lista de registros.
 * Evita imagens quebradas no Livro Sanitário depois que a URL original expira.
 */
export async function assinarFotosEvidencia(rows, campo = 'foto_url', ttlSegundos = 60 * 60 * 24) {
  if (!Array.isArray(rows) || rows.length === 0) return Array.isArray(rows) ? rows : [];
  const paths = [...new Set(rows.map((r) => extrairPathEvidencia(r?.[campo])).filter(Boolean))];
  if (paths.length === 0) return rows;
  try {
    const mapa = new Map();
    for (let i = 0; i < paths.length; i += 100) {
      const lote = paths.slice(i, i + 100);
      const { data, error } = await supabase.storage.from(EVIDENCE_BUCKET).createSignedUrls(lote, ttlSegundos);
      if (error || !Array.isArray(data)) continue;
      data.forEach((d) => {
        if (d?.signedUrl && !d.error && d.path) mapa.set(d.path, d.signedUrl);
      });
    }
    return rows.map((r) => {
      const p = extrairPathEvidencia(r?.[campo]);
      return p && mapa.has(p) ? { ...r, [campo]: mapa.get(p) } : r;
    });
  } catch (err) {
    console.error('Falha ao renovar URLs das evidências:', err);
    return rows;
  }
}

const ALLOWED_DOCUMENT_MIMES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/csv',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

/**
 * Upload seguro de documentos sanitários (PDF, DOC/DOCX, XLS/XLSX, CSV, Imagens) até 50MB.
 */
export async function uploadDocumentFile(file, restauranteId, categoria = 'documentos') {
  if (!file || typeof file.name !== 'string') {
    throw new Error('Nenhum arquivo selecionado.');
  }
  const maxBytes = 50 * 1024 * 1024;
  if (file.size <= 0 || file.size > maxBytes) {
    throw new Error('O documento deve ter até 50MB.');
  }
  const extOk = /\.(pdf|docx?|xlsx?|csv|jpe?g|png|webp)$/i.test(file.name);
  if (!extOk && (!file.type || !ALLOWED_DOCUMENT_MIMES.has(file.type.toLowerCase()))) {
    throw new Error('Formato não suportado. Envie PDF, DOC/DOCX, XLS/XLSX, CSV ou imagem.');
  }

  if (!isValidUuid(restauranteId)) {
    const localUrl = URL.createObjectURL(file);
    return {
      path: file.name,
      signedUrl: localUrl,
      fileName: file.name,
    };
  }

  const cleanExt = (file.name.split('.').pop() || 'pdf').toLowerCase().replace(/[^a-z0-9]/g, '');
  const uniqueId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const safeCat = ALLOWED_CATEGORIES.has(categoria) ? categoria : 'documentos';
  const filePath = `${restauranteId.trim()}/${safeCat}/${uniqueId}.${cleanExt}`;

  const { error: uploadError } = await supabase.storage
    .from('documentos-sanitarios')
    .upload(filePath, file, {
      contentType: file.type || 'application/octet-stream',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Falha ao enviar documento: ${uploadError.message}`);
  }

  const { data: signedData } = await supabase.storage
    .from('documentos-sanitarios')
    .createSignedUrl(filePath, 60 * 60 * 24 * 7);

  return {
    path: filePath,
    signedUrl: signedData?.signedUrl || null,
    fileName: file.name,
  };
}
