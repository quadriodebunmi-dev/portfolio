import { Router } from 'express';
import mongoose from 'mongoose';
import * as pub from '../controllers/public.js';
import * as pay from '../controllers/payments.js';
import * as auth from '../controllers/adminAuth.js';
import * as admin from '../controllers/adminContent.js';
import * as chat from '../controllers/chat.js';
import * as directUploads from '../controllers/directUploads.js';
import { crudController } from '../controllers/crud.js';
import { requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { imageUpload, documentUpload } from '../middleware/upload.js';
import { loginLimiter, resetLimiter, contactLimiter, checkoutLimiter, downloadLimiter, resendLimiter, chatLimiter } from '../middleware/rateLimits.js';
import * as v from '../validators/index.js';
import { Tool } from '../models/Tool.js';
import { Project } from '../models/Project.js';
import { Testimonial } from '../models/Testimonial.js';
import { Certificate } from '../models/Certificate.js';
import { DigitalProduct } from '../models/DigitalProduct.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get('/health', (_req, res) => res.json({ ok: true, db: mongoose.connection.readyState === 1 }));

/* ----- Public ----- */
router.get('/profile', pub.getProfile);
router.get('/site-settings', pub.getSiteSettings);
router.get('/tools', pub.listTools);
router.get('/projects', pub.listProjects);
router.get('/projects/:slug', pub.getProject);
router.get('/testimonials', pub.listTestimonials);
router.get('/certificates', pub.listCertificates);
router.get('/ebooks', pub.listProducts('ebook'));
router.get('/ebooks/:slug', pub.getProduct('ebook'));
router.get('/source-codes', pub.listProducts('source_code'));
router.get('/source-codes/:slug', pub.getProduct('source_code'));
router.get('/resume', downloadLimiter, pub.downloadResume);
router.post('/chat', chatLimiter, validate(v.chatSchema), chat.chat);
router.post('/contact', contactLimiter, validate(v.contactSchema), pub.submitContact);

/* ----- Checkout & downloads ----- */
router.post('/payments/initialize', checkoutLimiter, validate(v.checkoutSchema), pay.initializeOrder);
router.get('/payments/verify/:reference', checkoutLimiter, pay.verifyReference('order'));
router.post('/payments/resend', resendLimiter, validate(v.resendSchema), pay.resendDelivery);
router.post('/support/initialize', checkoutLimiter, validate(v.supportCheckoutSchema), pay.initializeSupport);
router.get('/support/verify/:reference', checkoutLimiter, pay.verifyReference('support'));
router.get('/downloads/:token', downloadLimiter, pay.download);
// The Paystack webhook is mounted in app.js so it can receive the raw body.

/* ----- Admin auth ----- */
router.post('/admin/auth/login', loginLimiter, validate(v.loginSchema), auth.login);
router.post('/admin/auth/forgot-password', resetLimiter, validate(v.forgotSchema), auth.forgotPassword);
router.post('/admin/auth/reset-password', resetLimiter, validate(v.resetSchema), auth.resetPassword);
router.post('/admin/auth/logout', requireAdmin, auth.logout);
router.get('/admin/auth/me', requireAdmin, auth.me);

/* ----- Admin (everything below requires an authenticated administrator) ----- */
const adm = Router();
adm.use(requireAdmin);

const mount = (path, c, schemas = {}) => {
  adm.get(path, c.list);
  adm.post(path, c.create);
  adm.put(`${path}/reorder`, validate(v.reorderSchema), c.reorder);
  adm.get(`${path}/:id`, c.get);
  adm.patch(`${path}/:id`, c.update);
  adm.put(`${path}/:id`, c.update);
  adm.delete(`${path}/:id`, c.remove);
};

mount('/tools', crudController({ Model: Tool, resource: 'tool', createSchema: v.toolSchema, updateSchema: v.toolSchema.partial(), searchFields: ['name'] }));
mount('/projects', crudController({ Model: Project, resource: 'project', createSchema: v.projectSchema, updateSchema: v.projectSchema.partial(), slugFrom: 'title', searchFields: ['title'] }));
mount('/certificates', crudController({ Model: Certificate, resource: 'certificate', createSchema: v.certificateSchema, updateSchema: v.certificateSchema.partial(), searchFields: ['title', 'issuer'] }));
mount('/testimonials', crudController({ Model: Testimonial, resource: 'testimonial', createSchema: v.testimonialSchema, updateSchema: v.testimonialSchema.partial(), searchFields: ['name', 'company'] }));
for (const [path, type] of [['/ebooks', 'ebook'], ['/source-codes', 'source_code']]) {
  mount(
    path,
    crudController({
      Model: DigitalProduct,
      resource: type,
      createSchema: v.productSchema,
      updateSchema: v.productUpdateSchema,
      scope: { type },
      slugFrom: 'title',
      searchFields: ['title'],
      beforeSave: admin.productBeforeSave,
      beforeDelete: admin.productBeforeDelete,
    }),
  );
}

adm.get('/dashboard', admin.dashboard);
adm.get('/profile', admin.getAdminProfile);
adm.put('/profile', validate(v.profileSchema), admin.updateAdminProfile);
adm.delete('/profile/resume', admin.removeResume);
adm.get('/settings', admin.getAdminSettings);
adm.put('/settings', validate(v.settingsSchema), admin.updateAdminSettings);

adm.post('/uploads/signature', directUploads.uploadSignature);
adm.post('/uploads/complete', directUploads.completeUpload);
adm.post('/uploads/image', imageUpload, admin.uploadImage);
adm.post('/uploads/product-file', documentUpload, admin.uploadProductFile);
adm.post('/uploads/resume', documentUpload, admin.uploadResume);

adm.get('/orders', admin.listOrders);
adm.get('/orders/export.csv', admin.exportOrders);
adm.get('/orders/:id', admin.getOrder);
adm.post('/orders/:id/resend', admin.resendOrderEmail);
adm.get('/supports', admin.listSupports);
adm.get('/messages', admin.listMessages);
adm.patch('/messages/:id', validate(v.messageStatusSchema), admin.updateMessage);
adm.delete('/messages/:id', admin.deleteMessage);
adm.get('/audit-logs', admin.listAudit);

router.use('/admin', adm);
router.use(asyncHandler(async (_req, res) => res.status(404).json({ error: { message: 'Not found' } })));

export default router;
