/** Escape user/database values before inserting them into email HTML. */
export const escapeHtml = (value: unknown): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** Currency formatting used by all order emails (amounts are stored in rupees). */
export const formatMoney = (amount: unknown): string => {
  const n = Number(amount);
  return `₹${Number.isFinite(n) ? n.toLocaleString('en-IN', { maximumFractionDigits: 2 }) : '0'}`;
};

/** DD/MM/YYYY, matching the format the previous templates used. */
export const formatDate = (value: unknown): string => {
  const d = value ? new Date(value as any) : new Date();
  const date = Number.isNaN(d.getTime()) ? new Date() : d;
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
};

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}
