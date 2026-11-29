// models/Report.ts
import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose'

const ReportSchema = new Schema(
  {
    // Who sent it. Kept as plain fields so a report survives even if the account is later deleted.
    username: { type: String, trim: true, maxlength: 80, default: '' },
    email: { type: String, trim: true, lowercase: true, maxlength: 254, default: '', index: true },
    uid: { type: String, trim: true, maxlength: 128, default: '' }, // the old Firebase uid, if you carry it over

    message: { type: String, required: [true, 'A message is required'], trim: true, minlength: 1, maxlength: 5000 },

    // 'reactivation' = a deactivated user asking to get their account back (sent from the inactive-account page)
    kind: { type: String, enum: ['report', 'reactivation'], default: 'report', index: true },

    resolved: { type: Boolean, default: false },
  },
  { timestamps: true } // createdAt / updatedAt
)

// Pending/resolved tabs plus newest-first sorting
ReportSchema.index({ resolved: 1, createdAt: -1 })

export type IReport = InferSchemaType<typeof ReportSchema> & { _id: mongoose.Types.ObjectId; createdAt: Date; updatedAt: Date }

// Reuse the compiled model during hot reload
const Report: Model<IReport> = (mongoose.models.Report as Model<IReport>) || mongoose.model<IReport>('Report', ReportSchema)

export default Report

// // models/Report.ts
// import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose'
//
// const ReportSchema = new Schema(
//   {
//     // Who sent it. Kept as plain fields so a report survives even if the account is later deleted.
//     username: { type: String, trim: true, maxlength: 80, default: '' },
//     email: { type: String, trim: true, lowercase: true, maxlength: 254, default: '', index: true },
//     uid: { type: String, trim: true, maxlength: 128, default: '' }, // the old Firebase uid, if you carry it over
//
//     message: { type: String, required: [true, 'A message is required'], trim: true, minlength: 1, maxlength: 5000 },
//
//     resolved: { type: Boolean, default: false },
//   },
//   { timestamps: true } // createdAt / updatedAt
// )
//
// // Pending/resolved tabs plus newest-first sorting
// ReportSchema.index({ resolved: 1, createdAt: -1 })
//
// export type IReport = InferSchemaType<typeof ReportSchema> & { _id: mongoose.Types.ObjectId; createdAt: Date; updatedAt: Date }
//
// // Reuse the compiled model during hot reload
// const Report: Model<IReport> = (mongoose.models.Report as Model<IReport>) || mongoose.model<IReport>('Report', ReportSchema)
//
// export default Report
