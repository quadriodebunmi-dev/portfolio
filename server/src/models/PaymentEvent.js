import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    eventKey: { type: String, required: true, unique: true },
    event: String,
    reference: String,
    processedAt: Date,
  },
  { timestamps: true },
);
eventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

export const PaymentEvent = mongoose.model('PaymentEvent', eventSchema);
