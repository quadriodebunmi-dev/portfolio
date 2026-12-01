import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema(
  {
    buyerName: { type: String, required: true, trim: true },
    buyerEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    items: [
      {
        _id: false,
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'DigitalProduct', required: true },
        title: String,
        price: Number,
        type: { type: String },
      },
    ],
    amount: { type: Number, required: true }, // kobo
    currency: { type: String, default: 'NGN' },
    paymentProvider: { type: String, default: 'paystack' },
    paymentReference: { type: String, required: true, unique: true },
    paymentStatus: { type: String, enum: ['pending', 'success', 'failed', 'cancelled', 'refunded'], default: 'pending', index: true },
    failureReason: String,
    paystack: { transactionId: Number, channel: String, paidAmount: Number },
    termsAcceptedAt: Date,
    fulfilmentStatus: { type: String, enum: ['pending', 'fulfilled'], default: 'pending' },
    emailStatus: { type: String, enum: ['pending', 'sent', 'failed'], default: 'pending', index: true },
    emailAttempts: { type: Number, default: 0 },
    emailLockUntil: Date,
    lastEmailError: String,
    lastResendAt: Date,
    paidAt: Date,
    deliveredAt: Date,
  },
  { timestamps: true },
);

export const Order = mongoose.model('Order', orderSchema);
