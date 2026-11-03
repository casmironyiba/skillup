import mongoose, { Schema, Model } from "mongoose";

export interface ITransaction {
  id?: string;
  userId?: string;
  userType?: "student" | "instructor" | "admin";
  amount?: number;
  currency?: string;
  status?: "pending" | "success" | "failed";
  type?: "purchase" | "subscription" | "payout";
  courseId?: string;
  courseName?: string;
  subscriptionType?: string;
  instructor?: string;
  paymentMethod?: string;
  paymentProvider: "stripe";
  gateway?: string;
  createdAt?: Date;
  invoiceUrl?: string;
  paymentIntentId?: string;
  nextBilling?: Date;
  description?: string;
}

const TransactionSchema = new Schema<ITransaction>(
  {
    userId: { type: String, required: true, index: true },
    userType: {
      type: String,
      enum: ["student", "instructor", "admin"],
      default: "student",
    },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "usd", lowercase: true },
    status: {
      type: String,
      enum: ["pending", "success", "failed"],
      default: "pending",
      index: true,
    },
    type: {
      type: String,
      enum: ["purchase", "subscription", "payout"],
      default: "purchase",
    },
    courseId: { type: String, index: true },
    courseName: String,
    subscriptionType: String,
    instructor: { type: String, index: true },
    paymentMethod: String,
    paymentProvider: { type: String, enum: ["stripe"], required: true },
    gateway: String,
    invoiceUrl: String,
    // Unique per Stripe PaymentIntent: this is what makes enrollment retries safe.
    // sparse so payouts or other rows without a PaymentIntent don't collide.
    paymentIntentId: { type: String, unique: true, sparse: true },
    nextBilling: Date,
    description: String,
  },
  { timestamps: true } // adds createdAt / updatedAt
);

TransactionSchema.index({ userId: 1, createdAt: -1 });

// Reuse the compiled model during Next.js hot reloads.
const Transaction: Model<ITransaction> =
  (mongoose.models.Transaction as Model<ITransaction>) ||
  mongoose.model<ITransaction>("Transaction", TransactionSchema);

export default Transaction;
