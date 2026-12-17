import { EMAIL_CONFIG } from '../config/email';
import { contactLine, renderButton, renderLayout } from './layout';
import { escapeHtml, formatDate, formatMoney, RenderedEmail } from './utils';

/** The subset of an Order document the order emails need. */
export interface OrderEmailData {
  _id: unknown;
  createdAt?: unknown;
  items: Array<{ product?: { name?: string } | null; quantity: number; price: number }>;
  subtotal: number;
  discount?: number;
  shippingFee?: number;
  total: number;
  paymentMethod?: string;
  paymentStatus?: string;
}

/** "Cash on Delivery (pending)" / "Razorpay (completed)". */
export const paymentLabel = (order: OrderEmailData): string =>
  `${order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Razorpay (online)'} (${order.paymentStatus || 'pending'})`;

const isCod = (order: OrderEmailData) => order.paymentMethod === 'cod';

const renderItemsTable = (items: OrderEmailData['items']): { html: string; text: string } => {
  const rows = items.map((item) => {
    const name = item.product?.name || 'Product';
    return {
      html: `
        <tr>
          <td style="padding: 15px 10px; border-bottom: 1px solid #e4e4e7;">
            <p style="margin: 0; font-weight: bold; color: #18181b; font-size: 15px;">${escapeHtml(name)}</p>
            <p style="margin: 5px 0 0; color: #71717a; font-size: 13px;">Qty: ${escapeHtml(item.quantity)}</p>
          </td>
          <td style="padding: 15px 0; border-bottom: 1px solid #e4e4e7; text-align: right;">
            <p style="margin: 0; font-weight: bold; color: #18181b; font-size: 15px;">${formatMoney(item.price)}</p>
          </td>
        </tr>`,
      text: `- ${name} x${item.quantity}: ${formatMoney(item.price)}`,
    };
  });
  return {
    html: `
      <h3 style="color: #18181b; font-size: 18px; margin-bottom: 15px; border-bottom: 2px solid #f4f4f5; padding-bottom: 10px;">Order Details</h3>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;"><tbody>${rows.map((r) => r.html).join('')}</tbody></table>`,
    text: rows.map((r) => r.text).join('\n'),
  };
};

const renderTotals = (order: OrderEmailData): { html: string; text: string } => {
  const discount = Number(order.discount) || 0;
  const shipping = Number(order.shippingFee) || 0;
  const row = (label: string, value: string, color = '#18181b') => `
    <tr>
      <td style="padding-bottom: 10px; color: #71717a; font-size: 14px;">${label}</td>
      <td style="padding-bottom: 10px; color: ${color}; font-weight: bold; font-size: 14px; text-align: right;">${value}</td>
    </tr>`;
  return {
    html: `
      <div style="background-color: #fafafa; border-radius: 8px; padding: 20px; margin-bottom: 30px;">
        <table style="width: 100%; border-collapse: collapse;">
          ${row('Subtotal:', formatMoney(order.subtotal))}
          ${discount > 0 ? row('Discount:', `-${formatMoney(discount)}`, '#15803d') : ''}
          ${row('Shipping:', shipping > 0 ? formatMoney(shipping) : 'Free')}
          <tr>
            <td style="padding-top: 15px; border-top: 1px solid #e4e4e7; color: #18181b; font-weight: bold; font-size: 16px;">Total:</td>
            <td style="padding-top: 15px; border-top: 1px solid #e4e4e7; color: #18181b; font-weight: bold; font-size: 18px; text-align: right;">${formatMoney(order.total)}</td>
          </tr>
        </table>
      </div>`,
    text: [
      `Subtotal: ${formatMoney(order.subtotal)}`,
      discount > 0 ? `Discount: -${formatMoney(discount)}` : '',
      `Shipping: ${shipping > 0 ? formatMoney(shipping) : 'Free'}`,
      `Total: ${formatMoney(order.total)}`,
    ].filter(Boolean).join('\n'),
  };
};

const renderOrderMeta = (order: OrderEmailData, extraHtml = ''): string => `
  <div style="background-color: #fafafa; border: 1px solid #f4f4f5; border-radius: 8px; padding: 20px; margin-bottom: 30px; text-align: center;">
    <p style="margin: 0 0 10px 0; color: #3f3f46; font-size: 15px;"><strong>Order ID:</strong> <span style="color: #18181b;">${escapeHtml(order._id)}</span></p>
    <p style="margin: 0 0 10px 0; color: #3f3f46; font-size: 15px;"><strong>Order Date:</strong> <span style="color: #18181b;">${formatDate(order.createdAt)}</span></p>
    <p style="margin: 0; color: #3f3f46; font-size: 15px;"><strong>Payment:</strong> <span style="color: #18181b;">${escapeHtml(paymentLabel(order))}</span></p>
    ${extraHtml}
  </div>`;

/** Sent once payment is verified and the order is saved. */
export const orderConfirmationEmail = (opts: { customerName: string; order: OrderEmailData; orderUrl: string }): RenderedEmail => {
  const appName = EMAIL_CONFIG.appName;
  const items = renderItemsTable(opts.order.items);
  const totals = renderTotals(opts.order);
  const contact = contactLine();
  const codNote = isCod(opts.order)
    ? `Please keep ${formatMoney(opts.order.total)} ready to pay in cash when your order is delivered.`
    : '';

  const bodyHtml = `
    <h2 style="color: #18181b; font-size: 20px; margin-top: 0; margin-bottom: 20px;">Order Confirmation</h2>
    <p style="color: #3f3f46; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
      Dear <strong>${escapeHtml(opts.customerName)}</strong>,<br><br>
      Thank you for your purchase! Your order has been placed successfully and is now being processed.
    </p>
    ${renderOrderMeta(opts.order)}
    ${items.html}
    ${totals.html}
    <p style="color: #3f3f46; font-size: 15px; line-height: 1.6; margin-bottom: 30px;">
      ${codNote ? `<strong>${escapeHtml(codNote)}</strong><br><br>` : ''}We will send you another email once your order has been shipped. ${contact.html}
    </p>
    ${renderButton(opts.orderUrl, 'View Order Details')}`;

  return {
    subject: `Order Confirmation - ${appName}`,
    html: renderLayout({ title: 'Order Confirmation', bodyHtml, preheader: `Your order ${String(opts.order._id)} is confirmed` }),
    text: [
      `Dear ${opts.customerName},`,
      '',
      'Thank you for your purchase! Your order has been placed successfully and is now being processed.',
      '',
      `Order ID: ${String(opts.order._id)}`,
      `Order Date: ${formatDate(opts.order.createdAt)}`,
      `Payment: ${paymentLabel(opts.order)}`,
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

const STATUS_COPY: Record<string, { color: string; message: string; subject: string }> = {
  processing: { color: '#f59e0b', message: 'Your order has been placed successfully and is now being processed.', subject: 'Order Placed' },
  shipped: { color: '#2563eb', message: 'Great news! Your order has been shipped and is on its way to you.', subject: 'Order Shipped' },
  delivered: { color: '#15803d', message: 'Your order has been delivered successfully. We hope you enjoy your purchase!', subject: 'Order Delivered' },
  cancelled: { color: '#ef4444', message: 'Your order has been cancelled. If you have been charged, a refund will be initiated shortly.', subject: 'Order Cancelled' },
};
const DEFAULT_STATUS = { color: '#15803d', message: 'There is an update regarding your recent order.', subject: 'Order Status Update' };

/** Sent when an admin changes an order's status. */
export const orderStatusEmail = (opts: { customerName: string; order: OrderEmailData; status: string; orderUrl: string }): RenderedEmail => {
  const appName = EMAIL_CONFIG.appName;
  const copy = STATUS_COPY[opts.status] || DEFAULT_STATUS;
  const items = renderItemsTable(opts.order.items);
  const totals = renderTotals(opts.order);
  const contact = contactLine();

  const statusBadge = `
    <p style="margin: 10px 0 0 0; color: #3f3f46; font-size: 15px;">Current Status:</p>
    <div style="display: inline-block; background-color: ${copy.color}15; color: ${copy.color}; padding: 8px 16px; border-radius: 20px; font-weight: bold; font-size: 16px; text-transform: uppercase; margin-top: 10px; border: 1px solid ${copy.color}40;">
      ${escapeHtml(opts.status)}
    </div>`;

  const bodyHtml = `
    <h2 style="color: #18181b; font-size: 20px; margin-top: 0; margin-bottom: 20px;">Order Status Update</h2>
    <p style="color: #3f3f46; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
      Dear <strong>${escapeHtml(opts.customerName)}</strong>,<br><br>
      ${copy.message}
    </p>
    ${renderOrderMeta(opts.order, statusBadge)}
    ${items.html}
    ${totals.html}
    <p style="color: #3f3f46; font-size: 15px; line-height: 1.6; margin-bottom: 30px;">
      Thank you for shopping with ${escapeHtml(appName)}. ${contact.html}
    </p>
    ${renderButton(opts.orderUrl, 'View Order History')}`;

  return {
    subject: `${copy.subject} - ${appName}`,
    html: renderLayout({ title: 'Order Status Update', bodyHtml, preheader: copy.message }),
    text: [
      `Dear ${opts.customerName},`,
      '',
      copy.message,
      '',
      `Order ID: ${String(opts.order._id)}`,
      `Order Date: ${formatDate(opts.order.createdAt)}`,
      `Payment: ${paymentLabel(opts.order)}`,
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
