import mongoose from 'mongoose';

// Prices are integers in kobo (NGN x 100).
const productSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['ebook', 'source_code'], required: true, index: true },
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true },
    description: { type: String, default: '' },
    coverImage: { type: String, default: '' },
    images: { type: [String], default: [] }, // extra gallery images (slideshow)
    price: { type: Number, required: true, min: 0 },
    discountPrice: { type: Number, min: 0 },
    currency: { type: String, default: 'NGN' },
    category: { type: String, default: '' },
    previewUrl: { type: String, default: '' }, // sample / preview link
    demoUrl: { type: String, default: '' },
    technologies: [String],
    features: [String],
    prerequisites: { type: String, default: '' },
    version: { type: String, default: '' },
    licenseTerms: { type: String, default: '' },
    seoTitle: { type: String, default: '' },
    seoDescription: { type: String, default: '' },
    // Private file reference. Never exposed by public endpoints.
    fileStorageKey: { type: String, default: '', select: false },
    fileName: { type: String, default: '' },
    fileSize: { type: Number, default: 0 },
    status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft', index: true },
    sortOrder: { type: Number, default: 0, index: true },
  },
  { timestamps: true },
);
productSchema.index({ type: 1, slug: 1 }, { unique: true });

export const effectivePrice = (p) => (p.discountPrice && p.discountPrice > 0 && p.discountPrice < p.price ? p.discountPrice : p.price);

export const DigitalProduct = mongoose.model('DigitalProduct', productSchema);
