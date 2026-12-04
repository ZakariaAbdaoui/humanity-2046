const MAX_BYTES = 450_000

/** Resize + JPEG-compress an image for local / P2P-friendly storage. */
export async function compressImageFile(
  file: File,
  maxSide = 720,
  quality = 0.72,
): Promise<{ dataUrl: string; width: number; height: number }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Only image files are allowed')
  }
  if (file.size > 8_000_000) {
    throw new Error('Image must be under 8 MB before compression')
  }

  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  let q = quality
  let dataUrl = canvas.toDataURL('image/jpeg', q)
  while (dataUrl.length > MAX_BYTES && q > 0.4) {
    q -= 0.08
    dataUrl = canvas.toDataURL('image/jpeg', q)
  }
  if (dataUrl.length > MAX_BYTES) {
    throw new Error('Compressed image is still too large — try a smaller photo')
  }
  return { dataUrl, width, height }
}
