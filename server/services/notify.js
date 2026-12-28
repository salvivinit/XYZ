import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const transport = env.smtp.host
  ? nodemailer.createTransport({ host: env.smtp.host, port: env.smtp.port, secure: env.smtp.port === 465,
      auth: { user: env.smtp.user, pass: env.smtp.pass } })
  : null;

export async function notifyInquiry(q) {
  if (!transport || !env.adminEmail) return console.log('Email not configured; inquiry saved only:', q.id);
  await transport.sendMail({
    from: env.smtp.user, to: env.adminEmail, replyTo: q.email,
    subject: `New inquiry from ${q.fullName.replace(/[\r\n]/g, ' ')}`,
    text: ['fullName', 'company', 'email', 'phone', 'website', 'services', 'budget', 'contactMethod', 'details']
      .map((k) => `${k}: ${q[k] ?? ''}`).join('\n'),
  });
}
