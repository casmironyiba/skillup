interface IUserSettings {
  theme?: 'light' | 'dark' | 'system'
  language?: string
  notifications?: {
    email?: boolean
    push?: boolean
    sms?: boolean
    courseUpdates?: boolean
    promotions?: boolean
  }
  privacy?: {
    profileVisible?: boolean
    showEmail?: boolean
    showProgress?: boolean
  }
  preferences?: {
    autoplay?: boolean
    playbackSpeed?: number
    subtitles?: boolean
  }
}

