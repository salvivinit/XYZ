import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { body } from 'express-validator';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/common.js';
import { createUploadSignature } from '../services/cloudinaryUpload.js';
import { finalizeImage } from '../controllers/uploadController.js';

const router = Router();
router.use(protect);
const uploadLimit = rateLimit({ windowMs: 15 * 60_000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false });
router.post('/signature', uploadLimit, validate([body('resourceType').isIn(['image', 'video'])]), (req, res) => {
  res.json(createUploadSignature(req.valid.resourceType, req.admin._id));
});
router.post('/finalize/image', uploadLimit, validate([body('uploadToken').isString().notEmpty()]), finalizeImage);
export default router;
