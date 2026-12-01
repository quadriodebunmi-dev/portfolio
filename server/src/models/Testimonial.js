import mongoose from 'mongoose';

const testimonialSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    role: { type: String, default: '' },
    company: { type: String, default: '' },
    content: { type: String, required: true },
    avatar: { type: String, default: '' },
    date: Date,
    isFeatured: { type: Boolean, default: false },
    status: { type: String, enum: ['pending', 'approved'], default: 'pending', index: true },
    sortOrder: { type: Number, default: 0, index: true },
  },
  { timestamps: true },
);

export const Testimonial = mongoose.model('Testimonial', testimonialSchema);
