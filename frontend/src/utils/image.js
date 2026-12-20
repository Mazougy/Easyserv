const MAX_SIDE = 1600
const QUALITY = 0.85

function encode(canvas, type) {
  return new Promise(resolve => canvas.toBlob(resolve, type, QUALITY))
}

/**
 * Shrinks a photo in the browser before upload: at most 1600 px on the longest side, re-encoded as WebP
 * (JPEG when WebP is unavailable). Smaller files upload faster and display without lag.
 * If anything fails, or the result is not smaller, the original file is returned unchanged.
 */
export async function prepareImage(file) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()

    let blob = await encode(canvas, 'image/webp')
    let extension = 'webp'
    if (!blob || blob.type !== 'image/webp') {
      blob = await encode(canvas, 'image/jpeg')
      extension = 'jpg'
    }
    if (!blob || blob.size === 0 || (scale === 1 && blob.size >= file.size)) return file
    const name = file.name.replace(/\.[^.]+$/, '') || 'photo'
    return new File([blob], `${name}.${extension}`, { type: blob.type })
  } catch {
    return file
  }
}
