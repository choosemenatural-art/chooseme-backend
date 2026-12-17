"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.closeEmailConnection = exports.verifyEmailConnection = exports.sendEmail = void 0;
const resend_1 = require("resend");
const email_1 = require("../config/email");
let client = null;
const getClient = () => {
    if (!client)
        client = new resend_1.Resend(email_1.EMAIL_CONFIG.resendApiKey);
    return client;
};
/** Quote the display name if it contains characters that are special in address headers. */
const formatFrom = (name, address) => {
    if (!name)
        return address;
    const safe = /[",<>@()[\]:;\\]/.test(name) ? `"${name.replace(/["\\]/g, '\\$&')}"` : name;
    return `${safe} <${address}>`;
};
const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/**
 * Send an email using Resend.
 *
 * @param options - recipient, subject, and plain-text `message` and/or `html`
 * @returns { success, provider, id } on success; throws on failure
 */
const sendEmail = async (options) => {
    if (!options.email || !options.email.includes('@')) {
        throw new Error('Invalid recipient email address');
    }
    const { errors } = (0, email_1.checkEmailConfig)();
    if (errors.length > 0) {
        throw new Error(`Email is not configured: ${errors.join('; ')}`);
    }
    const text = options.message || undefined;
    const html = options.html || (options.message ? `<p>${escapeHtml(options.message).replace(/\n/g, '<br>')}</p>` : undefined);
    if (!text && !html) {
        throw new Error('Email must have a message or html body');
    }
    const { data, error } = await getClient().emails.send({
        from: formatFrom(email_1.EMAIL_CONFIG.fromName, email_1.EMAIL_CONFIG.fromAddress),
        to: options.email,
        subject: options.subject,
        ...(html ? { html } : {}),
        ...(text ? { text } : {}),
        ...(email_1.EMAIL_CONFIG.replyTo ? { replyTo: email_1.EMAIL_CONFIG.replyTo } : {}),
    });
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
exports.sendEmail = sendEmail;
/**
 * Verify email configuration (kept for interface compatibility).
 * Resend is a stateless HTTPS API, so this only checks configuration.
 */
const verifyEmailConnection = async () => (0, email_1.checkEmailConfig)().errors.length === 0;
exports.verifyEmailConnection = verifyEmailConnection;
/** Kept for interface compatibility; Resend has no persistent connection to close. */
const closeEmailConnection = () => { };
exports.closeEmailConnection = closeEmailConnection;
//# sourceMappingURL=sendEmail.js.map