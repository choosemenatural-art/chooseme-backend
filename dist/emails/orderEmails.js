"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.orderStatusEmail = exports.orderConfirmationEmail = exports.paymentLabel = void 0;
const email_1 = require("../config/email");
const layout_1 = require("./layout");
const utils_1 = require("./utils");
/** "Cash on Delivery (pending)" / "Razorpay (completed)". */
const paymentLabel = (order) => `${order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Razorpay (online)'} (${order.paymentStatus || 'pending'})`;
exports.paymentLabel = paymentLabel;
const isCod = (order) => order.paymentMethod === 'cod';
const renderItemsTable = (items) => {
    const rows = items.map((item) => {
        const name = item.product?.name || 'Product';
        return {
            html: `
        <tr>
          <td style="padding: 15px 10px; border-bottom: 1px solid #e4e4e7;">
            <p style="margin: 0; font-weight: bold; color: #18181b; font-size: 15px;">${(0, utils_1.escapeHtml)(name)}</p>
            <p style="margin: 5px 0 0; color: #71717a; font-size: 13px;">Qty: ${(0, utils_1.escapeHtml)(item.quantity)}</p>
          </td>
          <td style="padding: 15px 0; border-bottom: 1px solid #e4e4e7; text-align: right;">
            <p style="margin: 0; font-weight: bold; color: #18181b; font-size: 15px;">${(0, utils_1.formatMoney)(item.price)}</p>
          </td>
        </tr>`,
            text: `- ${name} x${item.quantity}: ${(0, utils_1.formatMoney)(item.price)}`,
        };
    });
    return {
        html: `
      <h3 style="color: #18181b; font-size: 18px; margin-bottom: 15px; border-bottom: 2px solid #f4f4f5; padding-bottom: 10px;">Order Details</h3>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;"><tbody>${rows.map((r) => r.html).join('')}</tbody></table>`,
        text: rows.map((r) => r.text).join('\n'),
    };
};
const renderTotals = (order) => {
    const discount = Number(order.discount) || 0;
    const shipping = Number(order.shippingFee) || 0;
    const row = (label, value, color = '#18181b') => `
    <tr>
      <td style="padding-bottom: 10px; color: #71717a; font-size: 14px;">${label}</td>
      <td style="padding-bottom: 10px; color: ${color}; font-weight: bold; font-size: 14px; text-align: right;">${value}</td>
    </tr>`;
    return {
        html: `
      <div style="background-color: #fafafa; border-radius: 8px; padding: 20px; margin-bottom: 30px;">
        <table style="width: 100%; border-collapse: collapse;">
          ${row('Subtotal:', (0, utils_1.formatMoney)(order.subtotal))}
          ${discount > 0 ? row('Discount:', `-${(0, utils_1.formatMoney)(discount)}`, '#15803d') : ''}
          ${row('Shipping:', shipping > 0 ? (0, utils_1.formatMoney)(shipping) : 'Free')}
          <tr>
            <td style="padding-top: 15px; border-top: 1px solid #e4e4e7; color: #18181b; font-weight: bold; font-size: 16px;">Total:</td>
            <td style="padding-top: 15px; border-top: 1px solid #e4e4e7; color: #18181b; font-weight: bold; font-size: 18px; text-align: right;">${(0, utils_1.formatMoney)(order.total)}</td>
          </tr>
        </table>
      </div>`,
        text: [
            `Subtotal: ${(0, utils_1.formatMoney)(order.subtotal)}`,
            discount > 0 ? `Discount: -${(0, utils_1.formatMoney)(discount)}` : '',
            `Shipping: ${shipping > 0 ? (0, utils_1.formatMoney)(shipping) : 'Free'}`,
            `Total: ${(0, utils_1.formatMoney)(order.total)}`,
        ].filter(Boolean).join('\n'),
    };
};
const renderOrderMeta = (order, extraHtml = '') => `
  <div style="background-color: #fafafa; border: 1px solid #f4f4f5; border-radius: 8px; padding: 20px; margin-bottom: 30px; text-align: center;">
    <p style="margin: 0 0 10px 0; color: #3f3f46; font-size: 15px;"><strong>Order ID:</strong> <span style="color: #18181b;">${(0, utils_1.escapeHtml)(order._id)}</span></p>
    <p style="margin: 0 0 10px 0; color: #3f3f46; font-size: 15px;"><strong>Order Date:</strong> <span style="color: #18181b;">${(0, utils_1.formatDate)(order.createdAt)}</span></p>
    <p style="margin: 0; color: #3f3f46; font-size: 15px;"><strong>Payment:</strong> <span style="color: #18181b;">${(0, utils_1.escapeHtml)((0, exports.paymentLabel)(order))}</span></p>
    ${extraHtml}
  </div>`;
/** Sent once payment is verified and the order is saved. */
const orderConfirmationEmail = (opts) => {
    const appName = email_1.EMAIL_CONFIG.appName;
    const items = renderItemsTable(opts.order.items);
    const totals = renderTotals(opts.order);
    const contact = (0, layout_1.contactLine)();
    const codNote = isCod(opts.order)
        ? `Please keep ${(0, utils_1.formatMoney)(opts.order.total)} ready to pay in cash when your order is delivered.`
        : '';
    const bodyHtml = `
    <h2 style="color: #18181b; font-size: 20px; margin-top: 0; margin-bottom: 20px;">Order Confirmation</h2>
    <p style="color: #3f3f46; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
      Dear <strong>${(0, utils_1.escapeHtml)(opts.customerName)}</strong>,<br><br>
      Thank you for your purchase! Your order has been placed successfully and is now being processed.
    </p>
    ${renderOrderMeta(opts.order)}
    ${items.html}
    ${totals.html}
    <p style="color: #3f3f46; font-size: 15px; line-height: 1.6; margin-bottom: 30px;">
      ${codNote ? `<strong>${(0, utils_1.escapeHtml)(codNote)}</strong><br><br>` : ''}We will send you another email once your order has been shipped. ${contact.html}
    </p>
    ${(0, layout_1.renderButton)(opts.orderUrl, 'View Order Details')}`;
    return {
        subject: `Order Confirmation - ${appName}`,
        html: (0, layout_1.renderLayout)({ title: 'Order Confirmation', bodyHtml, preheader: `Your order ${String(opts.order._id)} is confirmed` }),
        text: [
            `Dear ${opts.customerName},`,
            '',
            'Thank you for your purchase! Your order has been placed successfully and is now being processed.',
            '',
            `Order ID: ${String(opts.order._id)}`,
            `Order Date: ${(0, utils_1.formatDate)(opts.order.createdAt)}`,
            `Payment: ${(0, exports.paymentLabel)(opts.order)}`,
            '',
            items.text,
            '',
            totals.text,
            '',
            codNote,
            `We will send you another email once your order has been shipped. ${contact.text}`,
            '',
            `View your order: ${opts.orderUrl}`,
            '',
            appName,
        ].join('\n'),
    };
};
exports.orderConfirmationEmail = orderConfirmationEmail;
const STATUS_COPY = {
    processing: { color: '#f59e0b', message: 'Your order has been placed successfully and is now being processed.', subject: 'Order Placed' },
    shipped: { color: '#2563eb', message: 'Great news! Your order has been shipped and is on its way to you.', subject: 'Order Shipped' },
    delivered: { color: '#15803d', message: 'Your order has been delivered successfully. We hope you enjoy your purchase!', subject: 'Order Delivered' },
    cancelled: { color: '#ef4444', message: 'Your order has been cancelled. If you have been charged, a refund will be initiated shortly.', subject: 'Order Cancelled' },
};
const DEFAULT_STATUS = { color: '#15803d', message: 'There is an update regarding your recent order.', subject: 'Order Status Update' };
/** Sent when an admin changes an order's status. */
const orderStatusEmail = (opts) => {
    const appName = email_1.EMAIL_CONFIG.appName;
    const copy = STATUS_COPY[opts.status] || DEFAULT_STATUS;
    const items = renderItemsTable(opts.order.items);
    const totals = renderTotals(opts.order);
    const contact = (0, layout_1.contactLine)();
    const statusBadge = `
    <p style="margin: 10px 0 0 0; color: #3f3f46; font-size: 15px;">Current Status:</p>
    <div style="display: inline-block; background-color: ${copy.color}15; color: ${copy.color}; padding: 8px 16px; border-radius: 20px; font-weight: bold; font-size: 16px; text-transform: uppercase; margin-top: 10px; border: 1px solid ${copy.color}40;">
      ${(0, utils_1.escapeHtml)(opts.status)}
    </div>`;
    const bodyHtml = `
    <h2 style="color: #18181b; font-size: 20px; margin-top: 0; margin-bottom: 20px;">Order Status Update</h2>
    <p style="color: #3f3f46; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
      Dear <strong>${(0, utils_1.escapeHtml)(opts.customerName)}</strong>,<br><br>
      ${copy.message}
    </p>
    ${renderOrderMeta(opts.order, statusBadge)}
    ${items.html}
    ${totals.html}
    <p style="color: #3f3f46; font-size: 15px; line-height: 1.6; margin-bottom: 30px;">
      Thank you for shopping with ${(0, utils_1.escapeHtml)(appName)}. ${contact.html}
    </p>
    ${(0, layout_1.renderButton)(opts.orderUrl, 'View Order History')}`;
    return {
        subject: `${copy.subject} - ${appName}`,
        html: (0, layout_1.renderLayout)({ title: 'Order Status Update', bodyHtml, preheader: copy.message }),
        text: [
            `Dear ${opts.customerName},`,
            '',
            copy.message,
            '',
            `Order ID: ${String(opts.order._id)}`,
            `Order Date: ${(0, utils_1.formatDate)(opts.order.createdAt)}`,
            `Payment: ${(0, exports.paymentLabel)(opts.order)}`,
            `Current Status: ${opts.status}`,
            '',
            items.text,
            '',
            totals.text,
            '',
            `Thank you for shopping with ${appName}. ${contact.text}`,
            '',
            `View your orders: ${opts.orderUrl}`,
            '',
            appName,
        ].join('\n'),
    };
};
exports.orderStatusEmail = orderStatusEmail;
//# sourceMappingURL=orderEmails.js.map