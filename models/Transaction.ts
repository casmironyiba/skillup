import mongoose, { Schema, Model } from "mongoose";

export interface ITransaction {
  id?: string;
  userId?: string;
  userType?: "student" | "instructor" | "admin";
  amount?: number;
  currency?: string;
  status?: "pending" | "success" | "failed" | "refunded"; // + refunded: set by the Stripe webhook on a full refund
  type?: "purchase" | "subscription" | "payout";
  courseId?: string;
  courseName?: string;
  subscriptionType?: string;
  instructor?: string;
  paymentMethod?: string;
  paymentProvider: "stripe";
  gateway?: string;
  createdAt?: Date;
  updatedAt?: Date;
  invoiceUrl?: string; // Stripe's hosted receipt link, saved when the payment succeeds
  paymentIntentId?: string;
  checkoutSessionId?: string; // + the Stripe Checkout session of the current payment attempt (cs_...)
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
      enum: ["pending", "success", "failed", "refunded"],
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
    // A payment attempt starts as a Checkout session before any PaymentIntent exists,
    // so the session id is how we find the transaction again (e.g. to close an old attempt).
    checkoutSessionId: { type: String, index: true, sparse: true },
    nextBilling: Date,
    description: String,
  },
  { timestamps: true } // adds createdAt / updatedAt
);

TransactionSchema.index({ userId: 1, createdAt: -1 });
TransactionSchema.index({ userId: 1, courseId: 1, status: 1 });

// Reuse the compiled model during Next.js hot reloads.
const Transaction: Model<ITransaction> =
  (mongoose.models.Transaction as Model<ITransaction>) ||
  mongoose.model<ITransaction>("Transaction", TransactionSchema);

export default Transaction;


// import mongoose, { Schema, Model } from "mongoose";
//
// export interface ITransaction {
//   id?: string;
//   userId?: string;
//   userType?: "student" | "instructor" | "admin";
//   amount?: number;
//   currency?: string;
//   status?: "pending" | "success" | "failed";
//   type?: "purchase" | "subscription" | "payout";
//   courseId?: string;
//   courseName?: string;
//   subscriptionType?: string;
//   instructor?: string;
//   paymentMethod?: string;
//   paymentProvider: "stripe";
//   gateway?: string;
//   createdAt?: Date;
//   updatedAt?: Date;
//   invoiceUrl?: string;
//   checkoutSessionId?: string; // Stripe Checkout session (cs_...), set when checkout starts
//   paymentIntentId?: string;
//   nextBilling?: Date;
//   description?: string;
// }
//
// const TransactionSchema = new Schema<ITransaction>(
//   {
//     userId: { type: String, required: true, index: true },
//     userType: {
//       type: String,
//       enum: ["student", "instructor", "admin"],
//       default: "student",
//     },
//     amount: { type: Number, required: true, min: 0 },
//     currency: { type: String, default: "usd", lowercase: true },
//     status: {
//       type: String,
//       enum: ["pending", "success", "failed"],
//       default: "pending",
//       index: true,
//     },
//     type: {
//       type: String,
//       enum: ["purchase", "subscription", "payout"],
//       default: "purchase",
//     },
//     courseId: { type: String, index: true },
//     courseName: String,
//     subscriptionType: String,
//     instructor: { type: String, index: true },
//     paymentMethod: String,
//     paymentProvider: { type: String, enum: ["stripe"], required: true },
//     gateway: String,
//     invoiceUrl: String,
//     // The webhook and the success page look the transaction up by this.
//     // sparse so rows that never started a Checkout session don't collide.
//     checkoutSessionId: { type: String, unique: true, sparse: true },
//     // Unique per Stripe PaymentIntent: this is what makes enrollment retries safe.
//     // sparse so payouts or other rows without a PaymentIntent don't collide.
//     paymentIntentId: { type: String, unique: true, sparse: true },
//     nextBilling: Date,
//     description: String,
//   },
//   { timestamps: true } // adds createdAt / updatedAt
// );
//
// TransactionSchema.index({ userId: 1, createdAt: -1 });
// // Ownership check and "one open attempt per course" lookup in the checkout route
// TransactionSchema.index({ userId: 1, courseId: 1, type: 1, status: 1 });
//
// // Reuse the compiled model during Next.js hot reloads.
// const Transaction: Model<ITransaction> =
//   (mongoose.models.Transaction as Model<ITransaction>) ||
//   mongoose.model<ITransaction>("Transaction", TransactionSchema);
//
// export default Transaction;
//
