import { useState, useRef, useEffect } from 'react';

/**
 * Hook para comprimir imagens no navegador antes do upload sanitário.
 * Converte imagens de celular (3MB - 10MB) para WebP ultraleve (120KB - 200KB) com 1200px max.
 * Inclui gerenciamento de ciclo de vida e liberação de memória de Object URLs (Prevenção de Leaks).
 */
export function useImageCompressor() {
  const [isCompressing, setIsCompressing] = useState(false);
  const activeUrlsRef = useRef([]);

  // Limpeza automática de todas as URLs alocadas no desmonte do componente
  useEffect(() => {
    return () => {
      activeUrlsRef.current.forEach((url) => {
        try {
          URL.revokeObjectURL(url);
        } catch (e) {
          // ignore
        }
      });
      activeUrlsRef.current = [];
    };
  }, []);

  const revokeUrl = (url) => {
    if (!url) return;
    try {
      URL.revokeObjectURL(url);
      activeUrlsRef.current = activeUrlsRef.current.filter((u) => u !== url);
    } catch (e) {
      // ignore
    }
  };

  const compressImage = (file, maxWidth = 1200, quality = 0.8) => {
    return new Promise((resolve, reject) => {
      setIsCompressing(true);
      const reader = new FileReader();

      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target.result;

        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            (blob) => {
              setIsCompressing(false);
              if (blob) {
                const cleanFileName = file.name.replace(/\.[^/.]+$/, '') + '.webp';
                const compressedFile = new File([blob], cleanFileName, {
                  type: 'image/webp',
                  lastModified: Date.now(),
                });
                const previewUrl = URL.createObjectURL(compressedFile);
                activeUrlsRef.current.push(previewUrl);

                resolve({
                  file: compressedFile,
                  previewUrl,
                  originalSize: file.size,
                  compressedSize: blob.size,
                });
              } else {
                reject(new Error('Falha na geração do blob WebP comprimido.'));
              }
            },
            'image/webp',
            quality
          );
        };

        img.onerror = (err) => {
          setIsCompressing(false);
          reject(new Error('Erro ao ler formato da imagem para compressão.'));
        };
      };

      reader.onerror = (err) => {
        setIsCompressing(false);
        reject(err);
      };

      reader.readAsDataURL(file);
    });
  };

  return { compressImage, isCompressing, revokeUrl };
}
