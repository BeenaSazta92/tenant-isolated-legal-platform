import { MailerOptions } from '@nestjs-modules/mailer';

export const mailConfig = (): MailerOptions => ({
  transport: {
    host: process.env.MAIL_HOST,
    port: parseInt(process.env.MAIL_PORT || '587', 10),
    secure: process.env.MAIL_SECURE === 'false',
    auth: {
      user: process.env.MAIL_USER,
      pass: process.env.MAIL_PASS
    },
  },
  defaults: {
    from: `"No Reply" <${process.env.MAIL_DEFAULT_FROM || 'no-reply@example.com'}>`,
  },
});