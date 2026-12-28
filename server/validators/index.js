import { body } from 'express-validator';

const text = (field, max, label) => body(field).isString().trim().isLength({ min: 1, max }).withMessage(`${label} is required`);
const optional = (field, max) => body(field).optional({ values: 'falsy' }).isString().trim().isLength({ max }).withMessage('Too long');

export const loginRules = [body('email').isEmail().withMessage('Enter a valid email'), text('password', 200, 'Password')];
export const emailRules = [body('email').isString().trim().isEmail().withMessage('Enter a valid email')];
export const inquiryRules = [
  text('fullName', 200, 'Full name'), ...emailRules,
  body('details').isString().trim().isLength({ min: 10, max: 5000 }).withMessage('Tell us a little more (10+ characters)'),
  optional('company', 200),
  body('phone').optional({ values: 'falsy' }).matches(/^[+\d][\d\s()-]{6,20}$/).withMessage('Enter a valid phone number'),
  body('website').optional({ values: 'falsy' }).isURL({ protocols: ['http', 'https'] }).withMessage('Enter a valid website'),
  body('services').optional().isArray({ max: 20 }), body('services.*').isString().isLength({ max: 100 }),
  optional('budget', 60),
  body('contactMethod').optional().isIn(['email', 'phone', 'whatsapp']).withMessage('Choose a contact method'),
];
export const inquiryUpdateRules = [
  body('status').optional().isIn(['pending', 'contacted', 'converted', 'rejected']).withMessage('Unknown status'),
  body('notes').optional().isString().isLength({ max: 5000 }),
];
