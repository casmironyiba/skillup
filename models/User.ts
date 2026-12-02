import mongoose, { Schema, Model, Types } from 'mongoose'

export type UserRole = 'student' | 'instructor' | 'admin'

export interface IUser {
  _id: Types.ObjectId
  userType: UserRole

  // identity
  name?: string
  email: string
  password?: string // bcrypt hash; absent for Google-only accounts
  username?: string
  photoURL?: string
  photoPublicId?: string // Cloudinary id, used to delete the previous photo
  bio?: string
  phone?: string
  notes?: string

  // status
  isActive: boolean
  isEmailVerified: boolean
  phoneVerified: boolean
  hasSignedIn: boolean
  lastLoggedIn?: Date
  streak: number
  feedback?: string

  // hidden by default
  verifyToken?: string
  verifyTokenExpiry?: Date
  verifyTokenSentAt?: Date
  stripeCustomerId?: string

  socialMedia?: Map<string, string>

  studentProfile?: {
    level?: string
    dateOfBirth?: Date
    education?: string
    interests: string[]
    goals: string[]
    wishlist: Types.ObjectId[]
    parentalConsent?: boolean
    emergencyContact?: { name?: string; phone?: string; relationship?: string }
  }

  instructorProfile?: {
    specializations: string[]
    experience?: string
    certifications: string[]
    languages: string[]
    timeZone?: string
    personalWebsite?: string
    linkedinProfile?: string
    resume?: string
  }

  adminProfile?: {
    department?: string
    jobTitle?: string
    adminLevel?: 'super' | 'moderator' | 'support' | 'content' | 'finance'
    permissions: string[]
  }

  createdAt: Date
  updatedAt: Date
}

const UserSchema = new Schema<IUser>(
  {
    // uid: { type: String, unique: true, sparse: true },
    userType: {
      type: String,
      enum: ['student', 'instructor', 'admin'],
      default: 'student',
      required: true,
      index: true,
    },

    name: { type: String, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Invalid email address'],
    },
    password: { type: String, select: false },
    username: { type: String, trim: true, unique: true, sparse: true },
    photoURL: String,
    photoPublicId: { type: String, select: false },
    bio: { type: String, maxlength: 1000 },
    phone: { type: String, trim: true, maxlength: 30 },
    notes: { type: String, maxlength: 2000 },

    isActive: { type: Boolean, default: true },
    isEmailVerified: { type: Boolean, default: false },
    phoneVerified: { type: Boolean, default: false },
    hasSignedIn: { type: Boolean, default: false },
    lastLoggedIn: Date,
    streak: { type: Number, default: 0, min: 0 },
    feedback: String,

    verifyToken: { type: String, select: false },
    verifyTokenExpiry: { type: Date, select: false },
    verifyTokenSentAt: { type: Date, select: false },
    stripeCustomerId: { type: String, select: false },

    socialMedia: { type: Map, of: String },

    studentProfile: {
      type: new Schema(
        {
          level: String,
          dateOfBirth: Date,
          education: String,
          interests: { type: [String], default: [] },
          goals: { type: [String], default: [] },
          wishlist: [{ type: Schema.Types.ObjectId, ref: 'Course' }],
          parentalConsent: Boolean,
          emergencyContact: { name: String, phone: String, relationship: String },
        },
        { _id: false }
      ),
    },

    instructorProfile: {
      type: new Schema(
        {
          specializations: { type: [String], default: [] },
          experience: String,
          certifications: { type: [String], default: [] },
          languages: { type: [String], default: [] },
          timeZone: String,
          personalWebsite: String,
          linkedinProfile: String,
          resume: String,
        },
        { _id: false }
      ),
    },

    adminProfile: {
      type: new Schema(
        {
          department: String,
          jobTitle: String,
          adminLevel: {
            type: String,
            enum: ['super', 'moderator', 'support', 'content', 'finance'],
          },
          permissions: { type: [String], default: [] },
        },
        { _id: false }
      ),
    },
  },
  { timestamps: true }
)

// Only keep the profile that matches the user's role
// (no `next` argument: current Mongoose versions don't pass one to synchronous hooks)
UserSchema.pre('validate', function () {
  if (this.userType !== 'student') this.studentProfile = undefined
  if (this.userType !== 'instructor') this.instructorProfile = undefined
  if (this.userType !== 'admin') this.adminProfile = undefined
})

if (process.env.NODE_ENV !== 'production' && mongoose.models.User) {
  mongoose.deleteModel('User')
}

const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>('User', UserSchema)

export default User

