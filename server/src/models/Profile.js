import mongoose from 'mongoose';

const profileSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', unique: true },
    name: { type: String, default: 'Your Name', trim: true },
    title: { type: String, default: 'Software developer', trim: true },
    shortBio: { type: String, default: '' },
    bio: { type: String, default: '' },
    profileImage: { type: String, default: '' },
    resumeFile: { storageKey: String, fileName: String, fileSize: Number },
    socialLinks: [{ _id: false, label: String, url: String }],
    contactEmail: { type: String, default: '' },
    // Optional manual overrides for the home page numbers. null = calculate automatically.
    stats: {
      projects: { type: Number, default: null },
      clients: { type: Number, default: null },
      reviews: { type: Number, default: null },
    },
  },
  { timestamps: true },
);

export const Profile = mongoose.model('Profile', profileSchema);
