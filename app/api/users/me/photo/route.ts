import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import { v2 as cloudinary } from 'cloudinary'
import connectDB from '@/lib/connectDB'
import User from '@/models/User'
import { getSessionUserId } from '@/lib/auth/session'
import { toSafeUser } from '@/lib/auth/sanitize'

export const runtime = 'nodejs'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

const MAX_BYTES = 4 * 1024 * 1024 // stays under typical serverless body limits (~4.5 MB)
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

export async function POST(req: Request) {
  try {
    const userId = await getSessionUserId()
    if (!userId || !mongoose.Types.ObjectId.isValid(String(userId))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const form = await req.formData().catch(() => null)
    const file = form?.get('file')
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 })
    }
    if (!ALLOWED.includes(file.type)) {
      return NextResponse.json({ error: 'Please select a JPG, PNG, WebP or GIF image' }, { status: 400 })
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'Image size should be less than 4MB' }, { status: 400 })
    }

    await connectDB()
    const user = await User.findById(userId).select('+photoPublicId')
    if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const buffer = Buffer.from(await file.arrayBuffer())
    const result = await new Promise<any>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          {
            folder: `profile-pictures/${userId}`,
            resource_type: 'image',
            transformation: [{ width: 512, height: 512, crop: 'fill', gravity: 'face' }],
          },
          (err, res) => (err ? reject(err) : resolve(res))
        )
        .end(buffer)
    })

    const oldPublicId = user.photoPublicId
    user.photoURL = result.secure_url
    user.photoPublicId = result.public_id
    await user.save()

    // Best effort: remove the previous upload
    if (oldPublicId) cloudinary.uploader.destroy(oldPublicId).catch(() => {})

    return NextResponse.json({ user: toSafeUser(user) })
  } catch (error) {
    console.error('Error uploading profile picture:', error)
    return NextResponse.json({ error: 'Failed to upload image. Please try again.' }, { status: 500 })
  }
}
