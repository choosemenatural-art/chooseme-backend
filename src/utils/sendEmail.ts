import { Resend } from 'resend';
import { EMAIL_CONFIG, checkEmailConfig } from '../config/email';

// Email options interface (unchanged from the previous SendGrid implementation)
interface EmailOptions {
  email: string;
  subject: string;
  message?: string;
  html?: string;
}

let client: Resend | null = null;
const getClient = (): Resend => {
  if (!client) client = new Resend(EMAIL_CONFIG.resendApiKey);
  return client;
};

/** Quote the display name if it contains characters that are special in address headers. */
const formatFrom = (name: string, address: string): string => {
  if (!name) return address;
  const safe = /[",<>@()[\]:;\\]/.test(name) ? `"${name.replace(/["\\]/g, '\\$&')}"` : name;
  return `${safe} <${address}>`;
};

const escapeHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Send an email using Resend.
 *
 * @param options - recipient, subject, and plain-text `message` and/or `html`
 * @returns { success, provider, id } on success; throws on failure
 */
export const sendEmail = async (options: EmailOptions): Promise<any> => {
  if (!options.email || !options.email.includes('@')) {
    throw new Error('Invalid recipient email address');
  }

  const { errors } = checkEmailConfig();
  if (errors.length > 0) {
    throw new Error(`Email is not configured: ${errors.join('; ')}`);
  }

  const text = options.message || undefined;
  const html = options.html || (options.message ? `<p>${escapeHtml(options.message).replace(/\n/g, '<br>')}</p>` : undefined);
  if (!text && !html) {
    throw new Error('Email must have a message or html body');
  }

  const { data, error } = await getClient().emails.send({
    from: formatFrom(EMAIL_CONFIG.fromName, EMAIL_CONFIG.fromAddress),
    to: options.email,
    subject: options.subject,
    ...(html ? { html } : {}),
    ...(text ? { text } : {}),
    ...(EMAIL_CONFIG.replyTo ? { replyTo: EMAIL_CONFIG.replyTo } : {}),
  } as any);

  if (error || !data) {
    console.error('❌ Failed to send email via Resend:', {
      name: error?.name,
      message: error?.message,
      subject: options.subject,
    });
    throw new Error(`Email sending failed: ${error?.message || 'unknown error'}`);
  }

  console.log('✅ Email sent via Resend:', { id: data.id, subject: options.subject });
  return { success: true, provider: 'resend', id: data.id };
};

/**
 * Verify email configuration (kept for interface compatibility).
 * Resend is a stateless HTTPS API, so this only checks configuration.
 */
export const verifyEmailConnection = async (): Promise<boolean> => checkEmailConfig().errors.length === 0;

/** Kept for interface compatibility; Resend has no persistent connection to close. */
export const closeEmailConnection = (): void => {};
