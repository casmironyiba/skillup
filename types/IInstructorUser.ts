import { PublicMetadata } from "./IBaseUser"
import { IBaseUser, IInstructorMetrics } from "./user"

export interface IInstructorUser extends IBaseUser {
  publicMetadata: PublicMetadata & { userType: 'instructor' }
  coursesCreated?: string[]
  coursesTeaching?: string[]
  students?: string[] // Student IDs following this instructor
  privateMetadata?: {
    settings?: IUserSettings
    paymentMethods?: IPaymentMethod[]
    defaultPaymentMethodId?: string
    stripeCustomerId?: string
    salary?: number
    employeeId?: string

    // Instructor-specific private data
    instructorMetrics?: IInstructorMetrics
    payoutSettings?: {
      accountId?: string
      routingNumber?: string
      accountNumber?: string
      minimumPayout?: number
      autoPayoutEnabled?: boolean
      payoutSchedule?: 'weekly' | 'monthly' | 'quarterly'
    }
    taxInfo?: {
      taxId?: string
      w9OnFile?: boolean
      taxCountry?: string
    }
  }
  unsafeMetadata?: {
    urls?: string[]
    socialMedia?: Record<string, string>
    linkedinProfile?: string
    personalWebsite?: string
    resume?: string
  }
}
