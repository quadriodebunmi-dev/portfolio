import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, default: '' },
    details: { type: String, default: '' },
    coverImage: { type: String, default: '' },
    images: { type: [String], default: [] }, // extra gallery images (slideshow)
    technologies: [String],
    liveUrl: { type: String, default: '' },
    sourceUrl: { type: String, default: '' },
    category: { type: String, default: '' },
    completedAt: Date,
    isFeatured: { type: Boolean, default: false },
    status: { type: String, enum: ['draft', 'published'], default: 'draft', index: true },
    sortOrder: { type: Number, default: 0, index: true },
  },
  { timestamps: true },
);

export const Project = mongoose.model('Project', projectSchema);
