import React, { useRef } from 'react';
import { Camera, Upload, X, CheckCircle, RefreshCw } from 'lucide-react';
import { useImageCompressor } from '../../../hooks/useImageCompressor';

export default function EvidenceUploader({ 
  label = "Foto da Evidência / Não-Conformidade", 
  onImageSelected, 
  currentPreview = null 
}) {
  const fileInputRef = useRef(null);
  const { compressImage, isCompressing } = useImageCompressor();

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const result = await compressImage(file, 1200, 0.8);
      onImageSelected(result);
    } catch (err) {
      console.error("Erro ao comprimir imagem:", err);
      alert("Não foi possível processar a imagem. Tente novamente.");
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-slate-700">
        {label}
      </label>

      {currentPreview ? (
        <div className="relative inline-block border-2 border-emerald-400 rounded-xl overflow-hidden shadow-xs bg-slate-900 group">
          <img 
            src={currentPreview} 
            alt="Evidência" 
            className="w-36 h-28 object-cover" 
          />
          <button
            type="button"
            onClick={() => onImageSelected(null)}
            className="absolute top-1.5 right-1.5 p-1 bg-rose-600 hover:bg-rose-700 text-white rounded-full transition-colors shadow-sm"
            title="Remover foto"
          >
            <X size={14} />
          </button>
          <div className="absolute bottom-0 inset-x-0 bg-black/70 text-[10px] text-emerald-300 py-0.5 px-1.5 flex items-center justify-center gap-1 font-medium">
            <CheckCircle size={10} /> WebP Otimizado
          </div>
        </div>
      ) : (
        <div 
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-3 text-center cursor-pointer transition-colors flex flex-col items-center justify-center gap-1.5 ${
            isCompressing 
              ? 'border-emerald-400 bg-emerald-50/50' 
              : 'border-slate-300 hover:border-emerald-500 hover:bg-emerald-50/30'
          }`}
        >
          {isCompressing ? (
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 py-2">
              <RefreshCw size={16} className="animate-spin text-emerald-600" />
              <span>Otimizando imagem para auditoria...</span>
            </div>
          ) : (
            <>
              <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
                <Camera size={16} />
              </div>
              <p className="text-xs font-semibold text-slate-700">Tirar foto ou anexar</p>
              <p className="text-[10px] text-slate-400">Otimizado para mobile (WebP automático)</p>
            </>
          )}

          <input 
            type="file" 
            ref={fileInputRef} 
            accept="image/*" 
            capture="environment" 
            className="hidden" 
            onChange={handleFileChange} 
          />
        </div>
      )}
    </div>
  );
}
