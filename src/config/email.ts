import dotenv from 'dotenv';
dotenv.config();

/**
 * Email + branding configuration.
 *
 * Everything that identifies the business (name, sender, URLs) comes from
 * environment variables. There are intentionally NO hard-coded fallbacks for
 * sender addresses or URLs: a missing value is reported by validateEmailConfig().
 */
const read = (name: string): string => (process.env[name] || '').trim();

export const EMAIL_CONFIG = {
  /** Resend API key (starts with "re_"). */
  resendApiKey: read('RESEND_API_KEY'),
  /** Sender address on a domain verified in Resend, e.g. no-reply@mail.<your-domain>. */
  fromAddress: read('EMAIL_FROM_ADDRESS'),
  /** Display name shown in the inbox. Defaults to APP_NAME. */
  fromName: read('EMAIL_FROM_NAME') || read('APP_NAME') || 'Choose me natural soap',
  /** Optional address that receives customer replies. */
  replyTo: read('EMAIL_REPLY_TO'),
  /** Business / brand name used in subjects, headers and footers. */
  appName: read('APP_NAME') || 'Choose me natural soap',
  /** Postal address and phone printed in every email footer. */
  businessAddress: '13/208 A, Moochikkal, Near Mundakkulam Auditorium, Malappuram, 673638',
  businessPhone: '+91 95673 64459',
  /** Public storefront URL used for links in emails (no trailing slash). */
  frontendUrl: read('FRONTEND_URL').replace(/\/+$/, ''),
  /** Optional brand colour for email headers and buttons (hex). */
  brandColor: read('EMAIL_BRAND_COLOR') || '#111827',
};

const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const FREE_MAILBOX_DOMAINS = ['gmail.com', 'googlemail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'live.com', 'icloud.com', 'aol.com'];

export interface EmailConfigReport {
  errors: string[];
  warnings: string[];
}

/** Checks the email configuration and returns every problem found. */
export const checkEmailConfig = (): EmailConfigReport => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const c = EMAIL_CONFIG;
  const isProd = (process.env.NODE_ENV || 'development') === 'production';

  if (!c.resendApiKey) errors.push('RESEND_API_KEY is not set');
  else if (!c.resendApiKey.startsWith('re_')) errors.push('RESEND_API_KEY does not look like a Resend key (expected "re_..." prefix)');

  if (!c.fromAddress) errors.push('EMAIL_FROM_ADDRESS is not set');
  else if (!EMAIL_RE.test(c.fromAddress)) errors.push('EMAIL_FROM_ADDRESS is not a valid email address');
  else {
    const domain = c.fromAddress.split('@')[1].toLowerCase();
    if (FREE_MAILBOX_DOMAINS.includes(domain)) {
      errors.push(`EMAIL_FROM_ADDRESS uses a free mailbox domain (${domain}); use an address on your own domain verified in Resend`);
    } else if (domain === 'resend.dev') {
      (isProd ? errors : warnings).push('EMAIL_FROM_ADDRESS uses resend.dev, which can only deliver to your own Resend account email (testing only)');
    }
  }

  if (!c.appName) errors.push('APP_NAME is not set');

  if (c.replyTo && !EMAIL_RE.test(c.replyTo)) errors.push('EMAIL_REPLY_TO is not a valid email address');

  if (!c.frontendUrl) errors.push('FRONTEND_URL is not set');
  else {
    try {
      const url = new URL(c.frontendUrl);
      if (isProd && url.protocol !== 'https:') errors.push('FRONTEND_URL must use https in production');
    } catch {
      errors.push('FRONTEND_URL is not a valid URL');
    }
  }

  if (!/^#[0-9a-fA-F]{6}$/.test(c.brandColor)) errors.push('EMAIL_BRAND_COLOR must be a 6-digit hex colour like #111827');

  return { errors, warnings };
};

/**
 * Startup validation.
 * - production: any error stops the server from starting (fail fast).
 * - other environments: problems are logged and the server still starts;
 *   sendEmail() will refuse to send until the configuration is fixed.
 */
export const validateEmailConfig = (): boolean => {
  const { errors, warnings } = checkEmailConfig();
  const isProd = (process.env.NODE_ENV || 'development') === 'production';

  warnings.forEach((w) => console.warn(`⚠️  Email config: ${w}`));

  if (errors.length === 0) {
    console.log('✅ Email configuration OK (provider: Resend)');
    return true;
  }

  const summary = `Email configuration is incomplete:\n${errors.map((e) => `  - ${e}`).join('\n')}`;
  if (isProd) {
    throw new Error(summary);
  }
  console.warn(`⚠️  ${summary}\n  Emails will NOT be sent until this is fixed (see RESEND_SETUP.md).`);
  return false;
};
