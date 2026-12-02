import { v2 as cloudinary } from 'cloudinary'

if (typeof window !== 'undefined') {
  throw new Error('lib/cloudinary.ts is server-only. Use lib/uploadToCloudinary.ts in the browser.')
}

cloudinary.config({
  // Falls back to the name you already expose to the browser, so you don't need it twice
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME ?? process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
})

export default cloudinary
