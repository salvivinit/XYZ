import { ActivityLog } from '../models/index.js';

export const log = (req, action, entity, label) =>
  ActivityLog.create({ admin: req.admin?._id, adminName: req.admin?.name, action, entity, label })
    .catch((e) => console.warn('Activity log failed', e.message));
