import { useEffect, useState } from 'preact/hooks';
import { getImage } from '../db/repo';

/**
 * Riduce una foto della galleria (max 1600 px sul lato lungo, JPEG 80 %),
 * così il diario resta leggero sul telefono.
 */
export async function compressImage(file: Blob, maxSide = 1600, quality = 0.8): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * k);
  const h = Math.round(bmp.height * k);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const out = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', quality));
  if (!out) throw new Error('compress failed');
  return out;
}

/** URL temporaneo di un'immagine salvata in IndexedDB (liberato quando non serve più). */
export function useImageUrl(id: string | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!id) {
      setUrl(null);
      return;
    }
    let u: string | null = null;
    let alive = true;
    void getImage(id).then((b) => {
      if (b && alive) setUrl((u = URL.createObjectURL(b)));
    });
    return () => {
      alive = false;
      if (u) URL.revokeObjectURL(u);
    };
  }, [id]);
  return url;
}
