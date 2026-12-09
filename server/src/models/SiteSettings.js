import mongoose from 'mongoose';

// Number of columns a card grid shows on phones, tablets and desktops.
const cols = (mobile, tablet, desktop) => ({
  mobile: { type: Number, default: mobile, min: 1, max: 2 },
  tablet: { type: Number, default: tablet, min: 1, max: 3 },
  desktop: { type: Number, default: desktop, min: 1, max: 4 },
});

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', unique: true },
    site: {
      title: { type: String, default: 'Portfolio' },
      description: { type: String, default: '' },
      logo: { type: String, default: '' },
      favicon: { type: String, default: '' },
      ogImage: { type: String, default: '' },
      keywords: { type: String, default: '' },
      navLinks: [{ _id: false, label: String, path: String }],
      footerLinks: [{ _id: false, label: String, url: String }],
      banner: { enabled: { type: Boolean, default: false }, text: { type: String, default: '' }, link: { type: String, default: '' } },
    },
    layout: {
      projects: cols(1, 2, 3),
      ebooks: cols(1, 2, 3),
      sourceCodes: cols(1, 2, 3),
      certificates: cols(1, 2, 3),
      testimonials: cols(1, 2, 2),
    },
    support: {
      enabled: { type: Boolean, default: true },
      message: { type: String, default: '' },
      suggestedAmounts: { type: [Number], default: [100000, 250000, 500000] }, // kobo
      allowCustom: { type: Boolean, default: true },
      minAmount: { type: Number, default: 10000 }, // kobo
      maxAmount: { type: Number, default: 100000000 }, // kobo
    },
    hireMe: {
      statement: { type: String, default: '' },
      services: [{ _id: false, title: String, description: String }],
      process: [{ _id: false, title: String, description: String }],
      availability: { type: String, enum: ['available', 'limited', 'unavailable'], default: 'available' },
      availabilityNote: { type: String, default: '' },
      resumeVisible: { type: Boolean, default: false },
    },
    contact: {
      pageText: { type: String, default: '' },
      phone: { type: String, default: '' },
      location: { type: String, default: '' },
    },
  },
  { timestamps: true },
);

export const SiteSettings = mongoose.model('SiteSettings', settingsSchema);

export async function getSettings() {
  return (await SiteSettings.findOne({ key: 'main' })) || (await SiteSettings.create({ key: 'main' }));
}
