import React, { useRef, useState } from 'react';
import { Camera, Upload, X, CheckCircle, RefreshCw, AlertCircle } from 'lucide-react';
import { useImageCompressor } from '../../../hooks/useImageCompressor';
import { uploadSanitaryEvidence } from '../../../utils/security';

/**
 * EvidenceUploader - Componente Mobile-First de Captura de Fotos Sanitárias
 * Otimizado para cozinhas: touch targets >= 44px, compressão automática WebP e upload seguro.
 */
export default function EvidenceUploader({ 
  label = "Foto da Evidência / Não-Conformidade", 
  onImageSelected, 
  currentPreview = null,
  restauranteId = null,
  categoria = 'equipamentos'
}) {
  const fileInputRef = useRef(null);
  const { compressImage, isCompressing, revokeUrl } = useImageCompressor();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);

    try {
      // 1. Compressão client-side imediata (reduz 3-10MB para ~150KB WebP)
      const compressed = await compressImage(file, 1200, 0.8);

      // 2. Se restauranteId fornecido, realiza upload direto para Supabase Storage
      if (restauranteId) {
        setIsUploading(true);
        const { publicUrl } = await uploadSanitaryEvidence(compressed.file, restauranteId, categoria);
        setIsUploading(false);
        onImageSelected(publicUrl);
      } else {
        // Fallback para preview local
        onImageSelected(compressed.previewUrl);
      }
    } catch (err) {
      setIsUploading(false);
      console.error("Erro no processamento da evidência:", err);
      setUploadError(err.message || "Não foi possível carregar a imagem. Tente novamente.");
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
      <label className="block text-xs font-bold text-slate-700 tracking-tight">
        {label}
      </label>

      {uploadError && (
        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle size={15} className="shrink-0" />
          <span className="leading-tight">{uploadError}</span>
        </div>
      )}

      {currentPreview ? (
        <div className="relative inline-block border-2 border-emerald-400 rounded-2xl overflow-hidden shadow-xs bg-slate-900 group">
          <img 
            src={currentPreview} 
            alt="Evidência Sanitária" 
            className="w-40 h-32 object-cover" 
          />
          <button
            type="button"
            onClick={handleRemove}
            className="touch-target absolute top-1.5 right-1.5 w-8 h-8 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white rounded-full transition-all shadow-md cursor-pointer"
            title="Remover foto"
          >
            <X size={16} />
          </button>
          <div className="absolute bottom-0 inset-x-0 bg-slate-950/85 backdrop-blur-xs text-[10px] text-emerald-300 py-1 px-2 flex items-center justify-center gap-1 font-bold">
            <CheckCircle size={12} /> Evidência Conforme
          </div>
        </div>
      ) : (
        <div 
          onClick={() => !isBusy && fileInputRef.current?.click()}
          className={`touch-target-lg border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2 ${
            isBusy 
              ? 'border-amber-400 bg-amber-50/50 cursor-wait' 
              : 'border-slate-300 hover:border-amber-500 hover:bg-amber-50/30 active:scale-99'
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
              <p className="text-[10px] text-slate-400">Touch target mínimo 48px • WebP &lt; 200KB</p>
            </>
          )}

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
