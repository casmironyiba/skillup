import { Timestamp } from "@google-cloud/firestore"
import { PublicMetadata } from "./IBaseUser"
import { IBaseUser } from "./user"

export interface IAdminUser extends IBaseUser {
  publicMetadata: PublicMetadata & { userType: 'admin' }
  permissions?: string[]
  adminLevel?: 'super' | 'moderator' | 'support' | 'content' | 'finance'
  managedUsers?: string[] // User IDs this admin manages
  accessHistory?: Array<{
    action: string
    timestamp: Timestamp
    resource?: string
    ipAddress?: string
  }>
  privateMetadata?: {
    settings?: IUserSettings
    salary?: number
    employeeId?: string
    accessLevel?: number

    // Admin-specific private data
    securityClearance?: 'low' | 'medium' | 'high' | 'critical'
    lastSecurityReview?: string
    emergencyAccess?: boolean
    auditTrail?: boolean
  }
  unsafeMetadata?: {
    urls?: string[]
    notes?: string
    flags?: string[]
    internalComments?: string
    riskLevel?: 'low' | 'medium' | 'high'
  }
}
