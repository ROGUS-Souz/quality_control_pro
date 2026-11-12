import { useState } from 'react';

/**
 * Hook para comprimir imagens no navegador antes do upload.
 * Converte imagens pesadas de celular (3MB - 10MB) para WebP leve (150KB - 250KB) com 1200px max.
 */
export function useImageCompressor() {
  const [isCompressing, setIsCompressing] = useState(false);

  const compressImage = (file, maxWidth = 1200, quality = 0.8) => {
    return new Promise((resolve, reject) => {
      setIsCompressing(true);
      const reader = new FileReader();
      reader.readAsDataURL(file);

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
                const compressedFile = new File([blob], file.name.replace(/\.[^/.]+$/, "") + ".webp", {
                  type: 'image/webp',
                  lastModified: Date.now(),
                });
                const previewUrl = URL.createObjectURL(compressedFile);
                resolve({ file: compressedFile, previewUrl, originalSize: file.size, compressedSize: blob.size });
              } else {
                reject(new Error("Falha na compressão da imagem"));
              }
            },
            'image/webp',
            quality
          );
        };

        img.onerror = (err) => {
          setIsCompressing(false);
          reject(err);
        };
      };

      reader.onerror = (err) => {
        setIsCompressing(false);
        reject(err);
      };
    });
  };

  return { compressImage, isCompressing };
}
