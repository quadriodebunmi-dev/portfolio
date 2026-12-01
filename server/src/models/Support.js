import mongoose from 'mongoose';

const supportSchema = new mongoose.Schema(
  {
    supporterName: { type: String, required: true, trim: true },
    supporterEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    message: { type: String, default: '' },
    amount: { type: Number, required: true }, // kobo
    currency: { type: String, default: 'NGN' },
    paymentReference: { type: String, required: true, unique: true },
    paymentStatus: { type: String, enum: ['pending', 'success', 'failed', 'cancelled', 'refunded'], default: 'pending', index: true },
    failureReason: String,
    paystack: { transactionId: Number, channel: String, paidAmount: Number },
    thankYouEmailStatus: { type: String, enum: ['pending', 'sent', 'failed'], default: 'pending', index: true },
    emailAttempts: { type: Number, default: 0 },
    emailLockUntil: Date,
    lastEmailError: String,
    paidAt: Date,
  },
  { timestamps: true },
);

export const Support = mongoose.model('Support', supportSchema);
