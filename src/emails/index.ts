export { otpEmail } from './otpEmail';
export { orderConfirmationEmail, orderStatusEmail } from './orderEmails';
export type { OrderEmailData } from './orderEmails';
export type { RenderedEmail } from './utils';

import { EMAIL_CONFIG } from '../config/email';

/** Build an absolute storefront link from FRONTEND_URL, e.g. frontendLink('/profile'). */
export const frontendLink = (path: string): string => `${EMAIL_CONFIG.frontendUrl}${path.startsWith('/') ? path : `/${path}`}`;
