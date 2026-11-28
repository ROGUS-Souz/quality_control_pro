import { useState, useRef, useEffect, useCallback } from 'react';

/**
 * Hook para comprimir imagens no navegador antes de upload ou preview.
 * Usa URL.createObjectURL (sem FileReader Base64 em heap), libera bitmap de canvas
 * e protege contra desmontagem assíncrona.
 */
export function useImageCompressor() {
  const [activeTasks, setActiveTasks] = useState(0);
  const activeUrlsRef = useRef([]);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    const urls = activeUrlsRef.current;
    return () => {
      isMountedRef.current = false;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const revokeUrl = useCallback((url) => {
    if (!url) return;
    URL.revokeObjectURL(url);
    activeUrlsRef.current = activeUrlsRef.current.filter((u) => u !== url);
  }, []);

  const compressImage = useCallback(
    (file, { maxWidth = 1024, maxHeight = 1024, quality = 0.75, createPreview = false } = {}) => {
      return new Promise((resolve, reject) => {
        if (!file || !file.type || !file.type.startsWith('image/')) {
          reject(new Error('O arquivo selecionado não é uma imagem válida.'));
          return;
        }

        if (isMountedRef.current) {
          setActiveTasks((prev) => prev + 1);
        }

        const sourceUrl = URL.createObjectURL(file);
        const img = new Image();

        const finishTask = () => {
          URL.revokeObjectURL(sourceUrl);
          if (isMountedRef.current) {
            setActiveTasks((prev) => Math.max(0, prev - 1));
          }
        };

        img.onload = () => {
          const canvas = document.createElement('canvas');
          try {
            let { width, height } = img;
            if (width > maxWidth || height > maxHeight) {
              const ratio = Math.min(maxWidth / width, maxHeight / height);
              width = Math.max(1, Math.round(width * ratio));
              height = Math.max(1, Math.round(height * ratio));
            }

            canvas.width = width;
            canvas.height = height;

            const ctx = canvas.getContext('2d');
            if (!ctx) {
              finishTask();
              reject(new Error('Memória insuficiente para processar a imagem.'));
              return;
            }

            ctx.drawImage(img, 0, 0, width, height);

            canvas.toBlob(
              (blob) => {
                canvas.width = 0;
                canvas.height = 0;
                finishTask();

                if (!blob) {
                  reject(new Error('Falha ao comprimir a imagem.'));
                  return;
                }

                const mimeType = blob.type || 'image/webp';
                const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/jpeg' ? 'jpg' : 'webp';
                const baseName = (file.name || 'evidencia').replace(/\.[^/.]+$/, '');
                const compressedFile = new File([blob], `${baseName}.${ext}`, {
                  type: mimeType,
                  lastModified: Date.now(),
                });

                let previewUrl = null;
                if (createPreview && isMountedRef.current) {
                  previewUrl = URL.createObjectURL(compressedFile);
                  activeUrlsRef.current.push(previewUrl);
                }

                resolve({
                  file: compressedFile,
                  previewUrl,
                  originalSize: file.size,
                  compressedSize: compressedFile.size,
                });
              },
              'image/webp',
              quality
            );
          } catch (err) {
            canvas.width = 0;
            canvas.height = 0;
            finishTask();
            reject(err);
          }
        };

        img.onerror = () => {
          finishTask();
          reject(new Error('Não foi possível decodificar a imagem selecionada.'));
        };

        img.src = sourceUrl;
      });
    },
    []
  );

  return { compressImage, revokeUrl, isCompressing: activeTasks > 0 };
}
