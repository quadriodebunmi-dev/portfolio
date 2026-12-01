import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { slugify } from '../utils/text.js';
import { audit } from '../models/AuditLog.js';

const isId = (id) => mongoose.isValidObjectId(id);

/**
 * Generic admin CRUD controller used for tools, projects, testimonials and digital products.
 * - scope: fixed filter/defaults (e.g. { type: 'ebook' })
 * - slugFrom: field used to generate a unique slug
 * - beforeSave(data, existing): throw AppError to block a save
 * - beforeDelete(doc): throw AppError to block a delete
 */
export function crudController({ Model, resource, createSchema, updateSchema, scope = {}, slugFrom, beforeSave, beforeDelete, searchFields = [], select = '' }) {
  async function uniqueSlug(base, excludeId) {
    const root = slugify(base) || 'item';
    let slug = root;
    for (let n = 2; await Model.exists({ ...scope, slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) }); n++) slug = `${root}-${n}`;
    return slug;
  }

  return {
    list: asyncHandler(async (req, res) => {
      const filter = { ...scope };
      if (req.query.status) filter.status = String(req.query.status);
      if (req.query.q && searchFields.length) {
        const rx = new RegExp(String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        filter.$or = searchFields.map((f) => ({ [f]: rx }));
      }
      const items = await Model.find(filter).select(select).sort({ sortOrder: 1, createdAt: -1 });
      res.json({ items });
    }),

    get: asyncHandler(async (req, res) => {
      if (!isId(req.params.id)) throw new AppError(404, 'Not found');
      const item = await Model.findOne({ _id: req.params.id, ...scope }).select(select);
      if (!item) throw new AppError(404, 'Not found');
      res.json({ item });
    }),

    create: asyncHandler(async (req, res) => {
      const data = createSchema.parse(req.body);
      await beforeSave?.(data, null);
      if (slugFrom) data.slug = await uniqueSlug(data.slug || data[slugFrom]);
      if (data.sortOrder === undefined) {
        const last = await Model.findOne(scope).sort({ sortOrder: -1 }).select('sortOrder');
        data.sortOrder = (last?.sortOrder ?? -1) + 1;
      }
      const item = await Model.create({ ...data, ...scope });
      await audit(req, 'create', resource, item._id, { title: item.title || item.name });
      res.status(201).json({ item });
    }),

    update: asyncHandler(async (req, res) => {
      if (!isId(req.params.id)) throw new AppError(404, 'Not found');
      const existing = await Model.findOne({ _id: req.params.id, ...scope }).select(Model.schema.path('fileStorageKey') ? '+fileStorageKey' : '');
      if (!existing) throw new AppError(404, 'Not found');
      const data = updateSchema.parse(req.body);
      delete data.type;
      await beforeSave?.(data, existing);
      if (slugFrom && data.slug !== undefined) data.slug = await uniqueSlug(data.slug || existing[slugFrom], existing._id);
      existing.set(data);
      if (data.discountPrice === null) existing.discountPrice = undefined;
      await existing.save();
      await audit(req, 'update', resource, existing._id, { fields: Object.keys(data) });
      res.json({ item: existing });
    }),

    remove: asyncHandler(async (req, res) => {
      if (!isId(req.params.id)) throw new AppError(404, 'Not found');
      const item = await Model.findOne({ _id: req.params.id, ...scope });
      if (!item) throw new AppError(404, 'Not found');
      await beforeDelete?.(item);
      await item.deleteOne();
      await audit(req, 'delete', resource, item._id, { title: item.title || item.name });
      res.json({ ok: true });
    }),

    reorder: asyncHandler(async (req, res) => {
      const { ids } = req.body;
      await Model.bulkWrite(ids.map((id, i) => ({ updateOne: { filter: { _id: id, ...scope }, update: { $set: { sortOrder: i } } } })));
      await audit(req, 'reorder', resource);
      res.json({ ok: true });
    }),
  };
}
