import mongoose from 'mongoose';

const auditSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
    adminEmail: String,
    action: { type: String, required: true },
    resource: String,
    resourceId: String,
    meta: mongoose.Schema.Types.Mixed,
    ip: String,
  },
  { timestamps: true },
);
auditSchema.index({ createdAt: -1 });

export const AuditLog = mongoose.model('AuditLog', auditSchema);

export async function audit(req, action, resource, resourceId, meta) {
  try {
    await AuditLog.create({
      admin: req.admin?._id,
      adminEmail: req.admin?.email || meta?.email,
      action,
      resource,
      resourceId: resourceId ? String(resourceId) : undefined,
      meta,
      ip: req.ip,
    });
  } catch (e) {
    console.error('[audit] failed', e.message);
  }
}
