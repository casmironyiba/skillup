const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
const COURSE_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_COURSE_PRESET

// XMLHttpRequest instead of fetch, because fetch has no upload progress
export function uploadToCloudinary(
  file: File,
  folder: string,
  onProgress?: (loadedBytes: number) => void,
  signal?: AbortSignal
): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    if (!CLOUD_NAME) return reject(new Error('NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME is not set'))
    if (!COURSE_PRESET) return reject(new Error('NEXT_PUBLIC_CLOUDINARY_COURSE_PRESET is not set'))
    if (signal?.aborted) return reject(new DOMException('Upload canceled', 'AbortError'))

    const body = new FormData()
    body.append('file', file)
    body.append('upload_preset', COURSE_PRESET)
    body.append('folder', folder)

    const xhr = new XMLHttpRequest()
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`) // "auto" handles images, videos and documents

    const onAbort = () => {
      xhr.abort()
      reject(new DOMException('Upload canceled', 'AbortError'))
    }
    // Stop listening once the request is over, so a finished upload can't be "canceled" later
    const cleanup = () => signal?.removeEventListener('abort', onAbort)
    signal?.addEventListener('abort', onAbort, { once: true })

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(e.loaded)
    }
    xhr.onload = () => {
      cleanup()
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const url: unknown = JSON.parse(xhr.responseText)?.secure_url
          if (typeof url !== 'string' || !url) throw new Error('missing secure_url')
          resolve(url)
        } catch {
          reject(new Error('Unexpected response from Cloudinary'))
        }
      } else {
        let message = `Upload failed (${xhr.status})`
        try {
          message = JSON.parse(xhr.responseText)?.error?.message || message
        } catch {
          // not JSON: keep the status message
        }
        reject(new Error(message))
      }
    }
    xhr.onerror = () => {
      cleanup()
      reject(new Error('Network error during upload'))
    }
    xhr.send(body)
  })
}

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype

// `File` does not exist on older Node versions, so check before using instanceof (this file can load during SSR)
const isFile = (v: unknown): v is File => typeof File !== 'undefined' && v instanceof File

// Every File anywhere inside a chapters/sections tree
export function collectFiles(value: unknown, acc: File[] = []): File[] {
  if (isFile(value)) acc.push(value)
  else if (Array.isArray(value)) value.forEach((v) => collectFiles(v, acc))
  else if (isPlainObject(value)) Object.values(value).forEach((v) => collectFiles(v, acc))
  return acc
}

// Same tree, with each File swapped for its uploaded URL
export async function replaceFilesDeep<T>(value: T, upload: (file: File) => Promise<string>): Promise<T> {
  if (isFile(value)) return (await upload(value)) as unknown as T
  if (Array.isArray(value)) {
    const out: unknown[] = []
    for (const item of value) out.push(await replaceFilesDeep(item, upload))
    return out as unknown as T
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value)) out[k] = await replaceFilesDeep(v, upload)
    return out as T
  }
  return value
}

// Editor-only fields that must not be saved to the database
const TRANSIENT_KEYS = new Set([
  'preview',
  'uploading',
  'uploadProgress',
  'uploadSpeed',
  'bytesTransferred',
  'totalBytes',
  'uploadStatus',
  'uploadError',
])

export function stripTransientFields<T>(value: T): T {
  if (Array.isArray(value)) return value.map((v) => stripTransientFields(v)) as unknown as T
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value)) {
      if (!TRANSIENT_KEYS.has(k)) out[k] = stripTransientFields(v)
    }
    return out as T
  }
  return value
}

// True while any material is still uploading
export function hasActiveUploads(value: unknown): boolean {
  if (Array.isArray(value)) return value.some((v) => hasActiveUploads(v))
  if (isPlainObject(value)) return value.uploading === true || Object.values(value).some((v) => hasActiveUploads(v))
  return false
}

