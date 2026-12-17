import { EMAIL_CONFIG } from '../config/email';
import { escapeHtml } from './utils';

/**
 * Shared wrapper for every email: branded header, content area, footer.
 * Branding comes from APP_NAME and EMAIL_BRAND_COLOR.
 */
export const renderLayout = (opts: { title: string; bodyHtml: string; preheader?: string }): string => {
  const appName = escapeHtml(EMAIL_CONFIG.appName);
  const brand = EMAIL_CONFIG.brandColor;
  const year = new Date().getFullYear();

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(opts.title)}</title>
</head>
<body style="margin: 0; padding: 24px 12px; background-color: #f4f4f5;">
  ${opts.preheader ? `<div style="display: none; max-height: 0; overflow: hidden;">${escapeHtml(opts.preheader)}</div>` : ''}
  <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e4e4e7; border-radius: 10px; overflow: hidden; background-color: #ffffff;">
    <div style="background-color: ${brand}; padding: 30px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 24px; letter-spacing: 2px; text-transform: uppercase;">${appName}</h1>
    </div>
    <div style="padding: 40px 30px;">
      ${opts.bodyHtml}
    </div>
    <div style="background-color: #fafafa; padding: 20px; text-align: center; border-top: 1px solid #e4e4e7;">
      <p style="color: #71717a; font-size: 13px; margin: 0 0 6px;">${escapeHtml(EMAIL_CONFIG.businessAddress)} &middot; ${escapeHtml(EMAIL_CONFIG.businessPhone)}</p>
      <p style="color: #71717a; font-size: 13px; margin: 0;">&copy; ${year} ${appName}. All rights reserved.</p>
    </div>
  </div>
</body>
</html>`;
};

/** A call-to-action button in the brand colour. */
export const renderButton = (href: string, label: string): string =>
  `<div style="text-align: center;">
    <a href="${escapeHtml(href)}" style="background-color: ${EMAIL_CONFIG.brandColor}; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: bold; font-size: 14px; display: inline-block;">${escapeHtml(label)}</a>
  </div>`;

/** Closing line that only promises replies when a reply-to address is configured. */
export const contactLine = (): { html: string; text: string } =>
  EMAIL_CONFIG.replyTo
    ? {
        html: 'If you have any questions, just reply to this email.',
        text: 'If you have any questions, just reply to this email.',
      }
    : {
        html: 'If you have any questions, please contact us through our website.',
        text: 'If you have any questions, please contact us through our website.',
      };
