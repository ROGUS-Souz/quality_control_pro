import React, { useRef, useState } from 'react';
import { Camera, X, CheckCircle, RefreshCw, AlertCircle } from 'lucide-react';
import { useImageCompressor } from '../../../hooks/useImageCompressor';
import { uploadSanitaryEvidence, validateImageFile, isValidUuid } from '../../../utils/security';
import { useToast } from '../../../context/ToastContext';

/**
 * EvidenceUploader - Componente Mobile-First de Captura de Fotos Sanitárias
 * Otimizado para cozinhas: touch targets >= 44px, validação pré-compressão, WebP e upload seguro.
 */
export default function EvidenceUploader({
  label = 'Foto da Evidência / Não-Conformidade',
  onImageSelected,
  currentPreview = null,
  restauranteId = null,
  categoria = 'geral',
  disabled = false,
}) {
  const fileInputRef = useRef(null);
  const { compressImage, isCompressing, revokeUrl } = useImageCompressor();
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);

    try {
      // 1. Validação de formato/magic bytes aceitando fotos originais de celular até 25MB
      const validation = await validateImageFile(file, 25 * 1024 * 1024);
      if (!validation.valid) {
        setUploadError(validation.error);
        toast.error(validation.error);
        return;
      }

      // 2. Compressão automática client-side (reduz fotos de 5-20MB para ~200-450KB em WebP)
      let compressed = await compressImage(file, {
        maxWidth: 1600,
        maxHeight: 1600,
        quality: 0.78,
        createPreview: !isValidUuid(restauranteId),
      });

      if (compressed.file.size > 5 * 1024 * 1024) {
        if (compressed.previewUrl) revokeUrl(compressed.previewUrl);
        compressed = await compressImage(file, {
          maxWidth: 1200,
          maxHeight: 1200,
          quality: 0.62,
          createPreview: !isValidUuid(restauranteId),
        });
      }

      if (compressed.file.size > 5 * 1024 * 1024) {
        const sizeErr = 'Mesmo após otimização, a imagem excedeu 5MB. Tente uma foto com menor resolução.';
        setUploadError(sizeErr);
        toast.error(sizeErr);
        return;
      }

      // 3. Se restauranteId UUID válido, realiza upload autenticado para Supabase Storage
      if (isValidUuid(restauranteId)) {
        setIsUploading(true);
        const { publicUrl } = await uploadSanitaryEvidence(compressed.file, restauranteId, categoria);
        onImageSelected(publicUrl);
        toast.success('Foto enviada e registrada com sucesso!');
      } else {
        onImageSelected(compressed.previewUrl);
        toast.success('Foto otimizada e anexada com sucesso!');
      }
    } catch (err) {
      console.error('Erro no processamento da evidência:', err);
      const errMsg = err.message || 'Não foi possível carregar a imagem. Tente novamente.';
      setUploadError(errMsg);
      toast.error(errMsg);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemove = () => {
    if (typeof currentPreview === 'string' && currentPreview.startsWith('blob:')) {
      revokeUrl(currentPreview);
    }
    onImageSelected(null);
    setUploadError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const isBusy = isCompressing || isUploading;

  return (
    <div className="space-y-2">
      <label className="block text-xs font-bold text-slate-700 tracking-tight">{label}</label>

      {uploadError && (
        <div
          role="alert"
          className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2"
        >
          <AlertCircle size={15} className="shrink-0" />
          <span className="leading-tight">{uploadError}</span>
        </div>
      )}

      {currentPreview ? (
        <div className="relative inline-block border-2 border-emerald-400 rounded-2xl overflow-hidden shadow-xs bg-slate-900 group">
          <a href={currentPreview} target="_blank" rel="noopener noreferrer" title="Abrir foto em tamanho real">
            <img src={currentPreview} alt="Evidência Sanitária" className="w-40 h-32 object-cover" />
          </a>
          {!disabled && (
            <button
              type="button"
              onClick={handleRemove}
              aria-label="Remover foto da evidência"
              className="touch-target absolute top-1.5 right-1.5 w-8 h-8 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white rounded-full transition-all shadow-md cursor-pointer"
              title="Remover foto"
            >
              <X size={16} />
            </button>
          )}
          <div className="absolute bottom-0 inset-x-0 bg-slate-950/85 backdrop-blur-xs text-[10px] text-emerald-300 py-1 px-2 flex items-center justify-center gap-1 font-bold">
            <CheckCircle size={12} /> {disabled ? 'Evidência Salva Hoje' : 'Evidência Registrada'}
          </div>
        </div>
      ) : disabled ? (
        <div className="p-3 rounded-xl border border-slate-200 bg-slate-100 text-[11px] font-semibold text-slate-500 italic">
          Aferição já concluída hoje (sem foto anexada).
        </div>
      ) : (
        <div className="w-full">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => fileInputRef.current?.click()}
            className={`w-full min-h-[112px] border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
              isBusy
                ? 'border-amber-400 bg-amber-50/50 cursor-wait'
                : 'border-slate-300 hover:border-amber-500 hover:bg-amber-50/30 active:scale-[0.99]'
            }`}
          >
            {isBusy ? (
              <div className="flex flex-col items-center gap-1.5 py-1 text-xs font-bold text-amber-700">
                <RefreshCw size={20} className="animate-spin text-amber-600" />
                <span>{isCompressing ? 'Otimizando foto WebP...' : 'Armazenando evidência legal...'}</span>
              </div>
            ) : (
              <>
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 shadow-2xs">
                  <Camera size={20} />
                </div>
                <p className="text-xs font-bold text-slate-800">Tirar foto com a câmera ou anexar</p>
                <p className="text-[10px] text-slate-500">Fotos de celular otimizadas automaticamente (WebP)</p>
              </>
            )}
          </button>

          <input
            type="file"
            ref={fileInputRef}
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            disabled={isBusy}
            className="hidden"
            onChange={handleFileChange}
          />
        </div>
      )}
    </div>
  );
}
