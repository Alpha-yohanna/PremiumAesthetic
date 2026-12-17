// Client-side image preparation for product/logo uploads.
//
// Images are downscaled in the browser, then uploaded to the public
// `store-media` bucket in Supabase Storage; its policies accept uploads from
// administrators only. The rest of the UI just deals with the image's URL.

import { adminSupabase } from '../../lib/supabase'

const BUCKET = 'store-media'

export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024

export function validateImage(file) {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return 'Please choose a JPG, PNG or WebP image.'
  if (file.size > MAX_IMAGE_BYTES) return 'Images must be 5 MB or smaller.'
  return null
}

/** Downsizes an image (longest edge `max`), uploads it and returns its public URL. */
export async function prepareImage(file, max = 720) {
  const blob = await resize(file, max)
  const path = `${crypto.randomUUID()}.${blob.type === 'image/webp' ? 'webp' : 'jpg'}`
  const bucket = adminSupabase.storage.from(BUCKET)
  const { error } = await bucket.upload(path, blob, { contentType: blob.type, cacheControl: '31536000' })
  if (error) throw new Error(`The image could not be uploaded: ${error.message}`)
  return bucket.getPublicUrl(path).data.publicUrl
}

/** Re-encodes as WebP, or JPEG where the browser cannot write WebP. */
function resize(file, max) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      canvas.toBlob((webp) => {
        if (webp?.type === 'image/webp') resolve(webp)
        else canvas.toBlob((jpeg) => (jpeg ? resolve(jpeg) : reject(new Error('That image could not be read.'))), 'image/jpeg', 0.85)
      }, 'image/webp', 0.82)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('That image could not be read.'))
    }
    img.src = url
  })
}
