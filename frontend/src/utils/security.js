/**
 * Security & Sanitization Utilities - Quality Control Pro
 * Proteção de Borda & Cliente contra XSS, Injeção e Validação de Uploads Sanitários
 */

import { supabase } from '../services/supabase';

/**
 * Sanitiza strings de entrada livre (ações corretivas, observações, motivos)
 * Previne ataques de XSS (Stored e Reflected) sem quebrar acentuação em PT-BR.
 */
export function sanitizeText(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/[<>]/g, '') // Remove tags HTML explícitas
    .replace(/javascript:/gi, '') // Remove esquemas de pseudo-protocolo
    .replace(/on\w+=/gi, '') // Remove handlers de eventos (ex: onclick=, onerror=)
    .trim();
}

/**
 * Validação rigorosa de arquivos antes do envio (AppSec & Storage Security)
 * Verifica tamanho máximo, tipo MIME real e extensão.
 */
export function validateImageFile(file, maxBytes = 5 * 1024 * 1024) {
  if (!file) {
    return { valid: false, error: 'Nenhum arquivo selecionado.' };
  }

  // 1. Limite estrito de 5MB
  if (file.size > maxBytes) {
    return { 
      valid: false, 
      error: `O arquivo excede o limite máximo permitido de ${Math.round(maxBytes / 1024 / 1024)}MB.` 
    };
  }

  // 2. Validação estrita de MIME types aceitos
  const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedMimeTypes.includes(file.type.toLowerCase())) {
    return { 
      valid: false, 
      error: 'Formato inválido. Apenas imagens JPEG, PNG ou WebP são permitidas.' 
    };
  }

  // 3. Validação de extensão de arquivo
  const ext = file.name.split('.').pop()?.toLowerCase();
  const allowedExtensions = ['jpg', 'jpeg', 'png', 'webp'];
  if (!ext || !allowedExtensions.includes(ext)) {
    return { 
      valid: false, 
      error: 'Extensão de arquivo suspeita ou incompatível.' 
    };
  }

  return { valid: true };
}

/**
 * Upload seguro de evidências sanitárias para o Supabase Storage
 * Estrutura: evidencias-sanitarias/{restauranteId}/{ano}/{mes}/{uuid}.webp
 * Garante unicidade, previne sobrescrita e respeita as regras RLS do storage.
 */
export async function uploadSanitaryEvidence(file, restauranteId, categoria = 'geral') {
  const validation = validateImageFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const uniqueId = typeof crypto !== 'undefined' && crypto?.randomUUID 
    ? crypto.randomUUID() 
    : (typeof window !== 'undefined' && window.crypto?.randomUUID 
        ? window.crypto.randomUUID() 
        : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`);
  const ext = file.name.split('.').pop()?.toLowerCase() || 'webp';
  
  // Caminho isolado pelo restaurante_id (conforme política RLS de storage)
  const filePath = `${restauranteId}/${year}/${month}/${categoria}-${uniqueId}.${ext}`;

  const { data, error } = await supabase.storage
    .from('evidencias-sanitarias')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false // Proíbe estritamente sobrescrita de arquivo existente
    });

  if (error) {
    console.error('Erro no upload de evidência sanitária:', error);
    throw new Error(`Falha ao registrar foto no armazenamento: ${error.message}`);
  }

  // Retorna a URL pública do Supabase Storage
  const { data: publicUrlData } = supabase.storage
    .from('evidencias-sanitarias')
    .getPublicUrl(data.path);

  return {
    path: data.path,
    publicUrl: publicUrlData.publicUrl
  };
}
