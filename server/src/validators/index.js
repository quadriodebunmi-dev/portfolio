import { z } from 'zod';
import { env } from '../config/env.js';

const trimmed = (max = 200) => z.string().trim().max(max);
const optionalUrl = z.union([z.literal(''), z.string().trim().max(500).refine((v) => /^https?:\/\//i.test(v) || v.startsWith('/'), 'Enter a full URL starting with http(s)://')]).optional();
const email = z.string().trim().toLowerCase().email('Enter a valid email address').max(200);
const kobo = z.number().int('Amount must be a whole number of kobo').min(0);
const tags = z.array(trimmed(60)).max(40);
const imageUrl = z.string().trim().min(1).max(500).refine((v) => /^https?:\/\//i.test(v) || v.startsWith('/'), 'Enter a full URL starting with http(s)://');
const imageList = z.array(imageUrl).max(20);
const statNumber = z.union([z.number().int().min(0).max(10000000), z.null()]).optional();
const optionalDate = z.union([z.coerce.date(), z.literal(''), z.null()]).optional().transform((v) => (v === '' || v === null ? undefined : v));

export const loginSchema = z.object({ email, password: z.string().min(1).max(200) });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ token: z.string().min(20).max(200), password: z.string().min(12, 'Use at least 12 characters').max(200) });

export const toolSchema = z.object({
  name: trimmed(80).min(1),
  logo: optionalUrl,
  website: optionalUrl,
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export const projectSchema = z.object({
  title: trimmed(160).min(1),
  slug: trimmed(100).optional(),
  description: trimmed(1000).optional(),
  details: trimmed(20000).optional(),
  coverImage: optionalUrl,
  images: imageList.optional(),
  technologies: tags.optional(),
  liveUrl: optionalUrl,
  sourceUrl: optionalUrl,
  category: trimmed(80).optional(),
  completedAt: optionalDate,
  isFeatured: z.boolean().optional(),
  status: z.enum(['draft', 'published']).optional(),
  sortOrder: z.number().int().optional(),
});

export const certificateSchema = z.object({
  title: trimmed(200).min(1),
  issuer: trimmed(160).optional(),
  description: trimmed(2000).optional(),
  image: optionalUrl,
  credentialId: trimmed(120).optional(),
  credentialUrl: optionalUrl,
  issueDate: optionalDate,
  expiryDate: optionalDate,
  skills: tags.optional(),
  isFeatured: z.boolean().optional(),
  status: z.enum(['draft', 'published']).optional(),
  sortOrder: z.number().int().optional(),
});

export const testimonialSchema = z.object({
  name: trimmed(100).min(1),
  role: trimmed(100).optional(),
  company: trimmed(100).optional(),
  content: trimmed(3000).min(1),
  avatar: optionalUrl,
  date: optionalDate,
  isFeatured: z.boolean().optional(),
  status: z.enum(['pending', 'approved']).optional(),
  sortOrder: z.number().int().optional(),
});

const productBase = {
  title: trimmed(200).min(1),
  slug: trimmed(100).optional(),
  description: trimmed(20000).optional(),
  coverImage: optionalUrl,
  images: imageList.optional(),
  price: kobo.min(env.minChargeKobo, `Price must be at least ${env.minChargeKobo / 100} NGN`),
  discountPrice: z.union([kobo, z.null()]).optional(),
  category: trimmed(80).optional(),
  previewUrl: optionalUrl,
  demoUrl: optionalUrl,
  technologies: tags.optional(),
  features: z.array(trimmed(300)).max(60).optional(),
  prerequisites: trimmed(2000).optional(),
  version: trimmed(40).optional(),
  licenseTerms: trimmed(10000).optional(),
  seoTitle: trimmed(120).optional(),
  seoDescription: trimmed(300).optional(),
  fileStorageKey: trimmed(300).optional(),
  fileName: trimmed(200).optional(),
  fileSize: z.number().int().min(0).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  sortOrder: z.number().int().optional(),
};
export const productSchema = z.object(productBase).refine((d) => d.discountPrice == null || d.discountPrice < d.price, { message: 'Discount price must be lower than the price', path: ['discountPrice'] });
export const productUpdateSchema = z.object(Object.fromEntries(Object.entries(productBase).map(([k, v]) => [k, v.optional()])));

export const profileSchema = z.object({
  name: trimmed(100).min(1),
  title: trimmed(160),
  shortBio: trimmed(600),
  bio: trimmed(10000),
  profileImage: optionalUrl,
  contactEmail: z.union([z.literal(''), email]),
  socialLinks: z.array(z.object({ label: trimmed(40).min(1), url: z.string().trim().url().max(300) })).max(15),
  stats: z.object({ projects: statNumber, clients: statNumber, reviews: statNumber }).optional(),
});

const gridCols = z.object({
  mobile: z.coerce.number().int().min(1).max(2),
  tablet: z.coerce.number().int().min(1).max(3),
  desktop: z.coerce.number().int().min(1).max(4),
});
const textItem = z.object({ title: trimmed(120).min(1), description: trimmed(1000) });
export const settingsSchema = z.object({
  site: z.object({
    title: trimmed(120).min(1),
    description: trimmed(300),
    logo: optionalUrl,
    favicon: optionalUrl,
    ogImage: optionalUrl,
    keywords: trimmed(300),
    navLinks: z.array(z.object({ label: trimmed(40).min(1), path: trimmed(100).min(1) })).max(15),
    footerLinks: z.array(z.object({ label: trimmed(40).min(1), url: trimmed(300).min(1) })).max(15),
    banner: z.object({ enabled: z.boolean(), text: trimmed(240), link: optionalUrl }),
  }),
  layout: z
    .object({ projects: gridCols, ebooks: gridCols, sourceCodes: gridCols, certificates: gridCols, testimonials: gridCols })
    .optional(),
  support: z.object({
    enabled: z.boolean(),
    message: trimmed(3000),
    suggestedAmounts: z.array(kobo.min(env.minChargeKobo)).max(8),
    allowCustom: z.boolean(),
    minAmount: kobo.min(env.minChargeKobo),
    maxAmount: kobo,
  }),
  hireMe: z.object({
    statement: trimmed(3000),
    services: z.array(textItem).max(20),
    process: z.array(textItem).max(12),
    availability: z.enum(['available', 'limited', 'unavailable']),
    availabilityNote: trimmed(300),
    resumeVisible: z.boolean(),
  }),
  contact: z.object({ pageText: trimmed(2000), phone: trimmed(40), location: trimmed(120) }),
});

export const contactSchema = z.object({
  name: trimmed(100).min(2, 'Enter your name'),
  email,
  subject: trimmed(150).min(3, 'Enter a subject'),
  message: trimmed(5000).min(10, 'Message is too short'),
  website: z.string().max(200).optional(), // honeypot: real users leave this empty
  startedAt: z.number().optional(), // client timestamp when the form was first shown
});
export const messageStatusSchema = z.object({ status: z.enum(['unread', 'read', 'resolved']) });

export const checkoutSchema = z.object({
  productId: z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid product'),
  buyerName: trimmed(100).min(2, 'Enter your name'),
  buyerEmail: email,
  acceptedTerms: z.boolean().optional(),
});
export const supportCheckoutSchema = z.object({
  amount: kobo,
  supporterName: trimmed(100).min(2, 'Enter your name'),
  supporterEmail: email,
  message: trimmed(1000).optional(),
});
export const resendSchema = z.object({ reference: z.string().trim().min(8).max(80), email });
export const reorderSchema = z.object({ ids: z.array(z.string().regex(/^[a-f0-9]{24}$/i)).min(1).max(500) });

export const chatSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().trim().min(1).max(1000) }))
    .min(1, 'Send at least one message')
    .max(30),
});
