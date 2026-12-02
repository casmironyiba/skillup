import {IBaseUser, ISubscription, IUserProgress} from "./user"

export default interface IStudentUser extends IBaseUser {
  // userType: { userType: 'student' }
  coursesEnrolled?: string[]
  courseProgress?: Record<string, IUserProgress> // courseId -> progress
  subscriptions?: ISubscription[]
  wishlist?: string[] // Course IDs
  certificates?: string[] // Certificate IDs
  privateMetadata?: {
    settings?: IUserSettings
    paymentMethods?: IPaymentMethod[]
    defaultPaymentMethodId?: string
    stripeCustomerId?: string
    parentalConsent?: boolean // for minors
    emergencyContact?: {
      name?: string
      phone?: string
      relationship?: string
    }
  }
  unsafeMetadata?: {
    urls?: string[]
    socialMedia?: Record<string, string>
    notes?: string
  }
}
