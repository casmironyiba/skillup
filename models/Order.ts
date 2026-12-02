import mongoose, { Schema, Model, Types } from 'mongoose'

export type OrderStatus = 'pending' | 'paid' | 'refunded' | 'failed'

export interface IOrder {
  _id: Types.ObjectId
  userId: Types.ObjectId        // buyer
  courseId: Types.ObjectId
  instructorId: Types.ObjectId  // copied from the course at purchase time
  amount: number                // what the student paid, minor units
  platformFee: number           // your cut, minor units
  currency: string
  status: OrderStatus
  stripePaymentIntentId?: string
  refundedAt?: Date
  createdAt: Date
  updatedAt: Date
}

const OrderSchema = new Schema<IOrder>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    instructorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true, min: 0 },
    platformFee: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: 'USD' },
    status: {
      type: String,
      enum: ['pending', 'paid', 'refunded', 'failed'],
      default: 'pending',
      index: true,
    },
    stripePaymentIntentId: { type: String },
    refundedAt: Date,
  },
  { timestamps: true }
)

OrderSchema.index({ instructorId: 1, status: 1, createdAt: -1 })
OrderSchema.index({ stripePaymentIntentId: 1 }, { unique: true, sparse: true })

const Order: Model<IOrder> =
  mongoose.models.Order || mongoose.model<IOrder>('Order', OrderSchema)

export default Order
