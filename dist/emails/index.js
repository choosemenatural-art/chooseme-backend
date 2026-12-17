"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.frontendLink = exports.orderStatusEmail = exports.orderConfirmationEmail = exports.otpEmail = void 0;
var otpEmail_1 = require("./otpEmail");
Object.defineProperty(exports, "otpEmail", { enumerable: true, get: function () { return otpEmail_1.otpEmail; } });
var orderEmails_1 = require("./orderEmails");
Object.defineProperty(exports, "orderConfirmationEmail", { enumerable: true, get: function () { return orderEmails_1.orderConfirmationEmail; } });
Object.defineProperty(exports, "orderStatusEmail", { enumerable: true, get: function () { return orderEmails_1.orderStatusEmail; } });
const email_1 = require("../config/email");
/** Build an absolute storefront link from FRONTEND_URL, e.g. frontendLink('/profile'). */
const frontendLink = (path) => `${email_1.EMAIL_CONFIG.frontendUrl}${path.startsWith('/') ? path : `/${path}`}`;
exports.frontendLink = frontendLink;
//# sourceMappingURL=index.js.map