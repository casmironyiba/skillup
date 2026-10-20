import mongoose, { Schema, Model, Types } from 'mongoose'

export type UserRole = 'student' | 'instructor' | 'admin'

export interface IUser {
  _id: Types.ObjectId
  uid?: string // external auth id (e.g. Clerk)
  role: UserRole

  // identity
  name?: string
  displayName?: string
  email: string
  username?: string
  photoURL?: string
  bio?: string

  // contact / location
  phone?: string
  country?: string
  cityState?: string
  postalCode?: string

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
    uid: { type: String, unique: true, sparse: true },
    role: {
      type: String,
      enum: ['student', 'instructor', 'admin'],
      default: 'student',
      required: true,
      index: true,
    },

    name: { type: String, trim: true },
    displayName: { type: String, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Invalid email address'],
    },
    username: { type: String, trim: true, unique: true, sparse: true },
    photoURL: String,
    bio: String,

    phone: String,
    country: String,
    cityState: String,
    postalCode: String,

    isActive: { type: Boolean, default: true },
    isEmailVerified: { type: Boolean, default: false },
    phoneVerified: { type: Boolean, default: false },
    hasSignedIn: { type: Boolean, default: false },
    lastLoggedIn: Date,
    streak: { type: Number, default: 0, min: 0 },
    feedback: String,

    verifyToken: { type: String, select: false },
    verifyTokenExpiry: { type: Date, select: false },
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
UserSchema.pre('validate', function (next) {
  if (this.role !== 'student') this.studentProfile = undefined
  if (this.role !== 'instructor') this.instructorProfile = undefined
  if (this.role !== 'admin') this.adminProfile = undefined
  next()
})

const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>('User', UserSchema)

export default User
