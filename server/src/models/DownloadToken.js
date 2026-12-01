import mongoose from 'mongoose';

const tokenSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'DigitalProduct', required: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    downloads: { type: Number, default: 0 },
    maxDownloads: { type: Number, default: 5 },
    revokedAt: Date,
  },
  { timestamps: true },
);
// Records are removed 30 days after expiry.
tokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });

export const DownloadToken = mongoose.model('DownloadToken', tokenSchema);
