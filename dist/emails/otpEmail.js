"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.otpEmail = void 0;
const email_1 = require("../config/email");
const layout_1 = require("./layout");
const utils_1 = require("./utils");
/** Email verification code, sent on registration ("initial") and on resend ("resend"). */
const otpEmail = (opts) => {
    const appName = email_1.EMAIL_CONFIG.appName;
    const isResend = opts.variant === 'resend';
    const intro = isResend ? 'Here is your new email verification code:' : 'Your email verification code is:';
    const bodyHtml = `
    <h2 style="color: #18181b; font-size: 20px; margin-top: 0; margin-bottom: 20px;">Verify your email</h2>
    <p style="color: #3f3f46; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">${intro}</p>
    <div style="background-color: #fafafa; border: 1px solid #e4e4e7; border-radius: 8px; padding: 20px; margin-bottom: 20px; text-align: center;">
      <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #18181b; font-family: 'Courier New', monospace;">${(0, utils_1.escapeHtml)(opts.otp)}</span>
    </div>
    <p style="color: #3f3f46; font-size: 15px; line-height: 1.6; margin-bottom: 0;">
      This code expires in ${opts.expiresInMinutes} minutes. If you didn't request it, you can ignore this email.
    </p>`;
    return {
        subject: `${appName} - Verify your email`,
        html: (0, layout_1.renderLayout)({ title: 'Verify your email', bodyHtml, preheader: `Your verification code is ${opts.otp}` }),
        text: `${intro} ${opts.otp}\n\nIt expires in ${opts.expiresInMinutes} minutes. If you didn't request it, you can ignore this email.\n\n${appName}`,
    };
};
exports.otpEmail = otpEmail;
//# sourceMappingURL=otpEmail.js.map