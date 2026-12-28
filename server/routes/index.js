import { Router } from 'express';
import { body, param } from 'express-validator';
import { rateLimit } from 'express-rate-limit';
import { protect, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/common.js';
import * as auth from '../controllers/auth.js';
import * as r from '../controllers/resources.js';
import * as videos from '../controllers/videos.js';
import * as uploads from '../controllers/uploadController.js';
import * as inquiries from '../controllers/inquiries.js';
import * as site from '../controllers/site.js';
import uploadRoutes from './uploads.js';
import { emailRules, inquiryRules, inquiryUpdateRules, loginRules } from '../validators/index.js';

const limit = (max, minutes) => rateLimit({
  windowMs: minutes * 60_000, limit: max, standardHeaders: 'draft-7',
  legacyHeaders: false, message: { message: 'Too many requests. Please try again later.' },
});
const id = validate([param('id').isMongoId().withMessage('Invalid id')]);
const router = Router();
const admin = [protect];
const owner = [protect, requireRole('admin')];
const videoFinalizeRules = validate([
  body('uploadToken').isString().notEmpty(),
  body('title').isString().trim().isLength({ min: 1, max: 200 }),
  body('description').optional().isString().isLength({ max: 3000 }),
  body('tags').optional().isArray({ max: 30 }),
  body('tags.*').optional().isString().isLength({ max: 40 }),
  body('category').optional({ values: 'falsy' }).isMongoId(),
  body('project').optional({ values: 'falsy' }).isMongoId(),
  body('thumbnail').optional({ values: 'falsy' }).isString().isLength({ max: 2000 }),
]);

router.post('/auth/login', limit(10, 15), validate(loginRules), auth.login);
router.post('/auth/logout', admin, auth.logout);
router.get('/auth/me', admin, auth.me);

// Public reads
router.get('/portfolio', r.portfolio.listPublic);
router.get('/portfolio/industries', r.industries);
router.get('/portfolio/:slug', r.portfolioBySlug);
router.get('/services', r.service.listPublic);
router.get('/services/:slug', r.serviceBySlug);
router.get('/blogs', r.blog.listPublic);
router.get('/blogs/:slug', r.blogBySlug);
router.get('/videos', videos.list(false));
router.get('/testimonials', r.testimonial.listPublic);
router.get('/faqs', r.faq.listPublic);
router.get('/categories', r.category.listPublic);
router.get('/settings', site.getSettings);
router.get('/search', limit(100, 1), site.search);

// Public writes
router.post('/inquiries', limit(5, 15), validate(inquiryRules), inquiries.create);
router.post('/newsletter', limit(5, 15), validate(emailRules), inquiries.subscribe);
router.post('/videos/:id/view', limit(30, 10), id, videos.view);

// Protected content writes
for (const [path, controller] of Object.entries({
  portfolio: r.portfolio, services: r.service, blogs: r.blog,
  testimonials: r.testimonial, faqs: r.faq, categories: r.category,
})) {
  router.post(`/${path}`, admin, controller.create);
  router.put(`/${path}/:id`, admin, id, controller.update);
  router.delete(`/${path}/:id`, owner, id, controller.remove);
  router.get(`/admin/${path}`, admin, controller.listAdmin);
  router.get(`/admin/${path}/:id`, admin, id, controller.getById);
}
router.put('/settings', owner, site.updateSettings);

router.get('/admin/videos', admin, videos.list(true));
router.post('/videos/finalize', admin, limit(20, 10), videoFinalizeRules, uploads.finalizeVideo);
router.post('/videos/:id/file/finalize', admin, limit(20, 10), id, validate([body('uploadToken').isString().notEmpty()]), uploads.finalizeVideoReplacement);
router.put('/videos/:id', admin, id, videos.update);
router.delete('/videos/:id', owner, id, videos.remove);

router.use('/uploads', uploadRoutes);

router.get('/inquiries', admin, inquiries.list);
router.get('/inquiries/export', admin, inquiries.exportCsv);
router.get('/inquiries/:id', admin, id, inquiries.get);
router.put('/inquiries/:id', admin, id, validate(inquiryUpdateRules), inquiries.update);
router.delete('/inquiries/:id', owner, id, inquiries.remove);
router.get('/admin/subscribers/export', admin, inquiries.subscribersCsv);
router.get('/admin/dashboard', admin, site.dashboard);

export default router;
