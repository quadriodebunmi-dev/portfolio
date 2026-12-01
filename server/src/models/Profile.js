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
  },
  { timestamps: true },
);

export const Profile = mongoose.model('Profile', profileSchema);
