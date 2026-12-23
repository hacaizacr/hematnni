/**
 * Convierte y redimensiona una imagen a WebP conservando transparencia.
 * También detecta si la imagen contiene píxeles transparentes para advertir
 * cuando el usuario sube un archivo con fondo sólido (ej. blanco).
 */
export async function optimizeImageToWebP(file, { maxSize = 900, quality = 0.86 } = {}) {
  const allowedTypes = ['image/png', 'image/webp', 'image/jpeg'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Formato no permitido. Sube una imagen PNG, WebP o JPG.');
  }

  const bitmap = await loadImageBitmap(file);
  const { width, height } = fitInsideSquare(bitmap.width, bitmap.height, maxSize);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);

  const hasTransparency = detectTransparency(ctx, width, height);

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error('No se pudo convertir la imagen a WebP.'));
      },
      'image/webp',
      quality
    );
  });

  if (typeof bitmap.close === 'function') {
    bitmap.close();
  }

  return {
    blob,
    width,
    height,
    originalSize: file.size,
    optimizedSize: blob.size,
    hasTransparency,
  };
}

function fitInsideSquare(width, height, maxSize) {
  if (width <= maxSize && height <= maxSize) {
    return { width, height };
  }
  const scale = Math.min(maxSize / width, maxSize / height);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function loadImageBitmap(file) {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(file);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer la imagen seleccionada.'));
    };
    img.src = url;
  });
}

function detectTransparency(ctx, width, height) {
  try {
    const sampleData = ctx.getImageData(0, 0, width, height).data;
    // Muestreamos cada 16 píxeles para que sea rápido incluso en imágenes grandes
    const step = 4 * 16;
    for (let i = 3; i < sampleData.length; i += step) {
      if (sampleData[i] < 245) return true;
    }
    return false;
  } catch {
    return true;
  }
}

export const formatFileSize = (bytes) => {
  if (!Number.isFinite(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
};
