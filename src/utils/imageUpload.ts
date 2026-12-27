export interface ScaledDimensions {
  width: number;
  height: number;
}

export interface CompressedImageResult {
  dataUrl: string;
  sizeKb: number;
  width: number;
  height: number;
}

export function computeScaledDimensions(
  srcWidth: number,
  srcHeight: number,
  maxSide = 720
): ScaledDimensions {
  if (srcWidth <= 0 || srcHeight <= 0) {
    return { width: maxSide, height: maxSide };
  }
  const longest = Math.max(srcWidth, srcHeight);
  if (longest <= maxSide) {
    return { width: Math.round(srcWidth), height: Math.round(srcHeight) };
  }
  const scale = maxSide / longest;
  return {
    width: Math.max(1, Math.round(srcWidth * scale)),
    height: Math.max(1, Math.round(srcHeight * scale)),
  };
}

/**
 * Resizes and compresses a user-selected image file into a compact JPEG data URL
 * so custom product photos fit comfortably inside localStorage and store-data.json.
 */
export async function compressImageFile(
  file: File,
  maxSide = 720,
  maxChars = 200_000
): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read image file.'));
    };
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode image file.'));
    el.src = rawDataUrl;
  });

  const dims = computeScaledDimensions(img.naturalWidth || img.width, img.naturalHeight || img.height, maxSide);
  const canvas = document.createElement('canvas');
  canvas.width = dims.width;
  canvas.height = dims.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas image processing is unavailable in this browser.');
  }

  // Fill with white before drawing so transparent PNGs become clean product photos
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, dims.width, dims.height);
  ctx.drawImage(img, 0, 0, dims.width, dims.height);

  let dataUrl = canvas.toDataURL('image/jpeg', 0.8);
  if (dataUrl.length > maxChars) {
    dataUrl = canvas.toDataURL('image/jpeg', 0.62);
  }
  if (dataUrl.length > maxChars) {
    const smaller = computeScaledDimensions(dims.width, dims.height, 480);
    canvas.width = smaller.width;
    canvas.height = smaller.height;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, smaller.width, smaller.height);
    ctx.drawImage(img, 0, 0, smaller.width, smaller.height);
    dataUrl = canvas.toDataURL('image/jpeg', 0.65);
    dims.width = smaller.width;
    dims.height = smaller.height;
  }

  return {
    dataUrl,
    sizeKb: Math.max(1, Math.round((dataUrl.length * 0.75) / 1024)),
    width: dims.width,
    height: dims.height,
  };
}
