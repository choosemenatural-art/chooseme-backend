"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.contactLine = exports.renderButton = exports.renderLayout = void 0;
const email_1 = require("../config/email");
const utils_1 = require("./utils");
/**
 * Shared wrapper for every email: branded header, content area, footer.
 * Branding comes from APP_NAME and EMAIL_BRAND_COLOR.
 */
const renderLayout = (opts) => {
    const appName = (0, utils_1.escapeHtml)(email_1.EMAIL_CONFIG.appName);
    const brand = email_1.EMAIL_CONFIG.brandColor;
    const year = new Date().getFullYear();
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${(0, utils_1.escapeHtml)(opts.title)}</title>
</head>
<body style="margin: 0; padding: 24px 12px; background-color: #f4f4f5;">
  ${opts.preheader ? `<div style="display: none; max-height: 0; overflow: hidden;">${(0, utils_1.escapeHtml)(opts.preheader)}</div>` : ''}
  <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e4e4e7; border-radius: 10px; overflow: hidden; background-color: #ffffff;">
    <div style="background-color: ${brand}; padding: 30px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 24px; letter-spacing: 2px; text-transform: uppercase;">${appName}</h1>
    </div>
    <div style="padding: 40px 30px;">
      ${opts.bodyHtml}
    </div>
    <div style="background-color: #fafafa; padding: 20px; text-align: center; border-top: 1px solid #e4e4e7;">
      <p style="color: #71717a; font-size: 13px; margin: 0 0 6px;">${(0, utils_1.escapeHtml)(email_1.EMAIL_CONFIG.businessAddress)} &middot; ${(0, utils_1.escapeHtml)(email_1.EMAIL_CONFIG.businessPhone)}</p>
      <p style="color: #71717a; font-size: 13px; margin: 0;">&copy; ${year} ${appName}. All rights reserved.</p>
    </div>
  </div>
</body>
</html>`;
};
exports.renderLayout = renderLayout;
/** A call-to-action button in the brand colour. */
const renderButton = (href, label) => `<div style="text-align: center;">
    <a href="${(0, utils_1.escapeHtml)(href)}" style="background-color: ${email_1.EMAIL_CONFIG.brandColor}; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: bold; font-size: 14px; display: inline-block;">${(0, utils_1.escapeHtml)(label)}</a>
  </div>`;
exports.renderButton = renderButton;
/** Closing line that only promises replies when a reply-to address is configured. */
const contactLine = () => email_1.EMAIL_CONFIG.replyTo
    ? {
        html: 'If you have any questions, just reply to this email.',
        text: 'If you have any questions, just reply to this email.',
    }
    : {
        html: 'If you have any questions, please contact us through our website.',
        text: 'If you have any questions, please contact us through our website.',
    };
exports.contactLine = contactLine;
//# sourceMappingURL=layout.js.map