"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatDate = exports.formatMoney = exports.escapeHtml = void 0;
/** Escape user/database values before inserting them into email HTML. */
const escapeHtml = (value) => String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
exports.escapeHtml = escapeHtml;
/** Currency formatting used by all order emails (amounts are stored in rupees). */
const formatMoney = (amount) => {
    const n = Number(amount);
    return `₹${Number.isFinite(n) ? n.toLocaleString('en-IN', { maximumFractionDigits: 2 }) : '0'}`;
};
exports.formatMoney = formatMoney;
/** DD/MM/YYYY, matching the format the previous templates used. */
const formatDate = (value) => {
    const d = value ? new Date(value) : new Date();
    const date = Number.isNaN(d.getTime()) ? new Date() : d;
    return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
};
exports.formatDate = formatDate;
//# sourceMappingURL=utils.js.map