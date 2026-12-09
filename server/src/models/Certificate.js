import mongoose from 'mongoose';

const certificateSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    issuer: { type: String, default: '', trim: true }, // organisation that issued it
    description: { type: String, default: '' },
    image: { type: String, default: '' }, // picture / scan of the certificate
    credentialId: { type: String, default: '' },
    credentialUrl: { type: String, default: '' }, // link where anyone can verify it
    issueDate: Date,
    expiryDate: Date,
    skills: [String],
    isFeatured: { type: Boolean, default: false },
    status: { type: String, enum: ['draft', 'published'], default: 'draft', index: true },
    sortOrder: { type: Number, default: 0, index: true },
  },
  { timestamps: true },
);

export const Certificate = mongoose.model('Certificate', certificateSchema);
