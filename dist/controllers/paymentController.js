"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateOrderStatus = exports.getAllOrders = exports.getMyOrders = exports.verifyPayment = exports.createOrder = exports.placeCodOrder = void 0;
const razorpay_1 = __importDefault(require("razorpay"));
const crypto_1 = __importDefault(require("crypto"));
const Order_1 = __importDefault(require("../models/Order"));
const Product_1 = require("../models/Product");
const sendEmail_1 = require("../utils/sendEmail");
const emails_1 = require("../emails");
const dotenv_1 = __importDefault(require("dotenv"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
dotenv_1.default.config();
const razorpayInstance = new razorpay_1.default({
    key_id: process.env.RAZORPAY_KEY_ID || 'dummy_key_id',
    key_secret: process.env.RAZORPAY_KEY_SECRET || 'dummy_key_secret',
});
const SHIPPING_FEE = 0;
const isRazorpayConfigured = () => !!process.env.RAZORPAY_KEY_ID &&
    !!process.env.RAZORPAY_KEY_SECRET &&
    process.env.RAZORPAY_KEY_ID !== 'dummy_key_id';
// Prices come from the database, never from the browser, so a customer can't change what they pay.
const priceItems = async (rawItems) => {
    if (!Array.isArray(rawItems) || rawItems.length === 0)
        throw new Error('Your cart is empty.');
    const items = [];
    for (const raw of rawItems) {
        const quantity = Math.floor(Number(raw?.quantity));
        if (!raw?.product || !Number.isFinite(quantity) || quantity < 1)
            throw new Error('Invalid cart item.');
        const product = await Product_1.Product.findById(raw.product).lean();
        if (!product)
            throw new Error('A product in your cart is no longer available.');
        const variant = product.variants?.find((v) => v.volume === raw.size) || product.variants?.[0];
        if (!variant || !(variant.price > 0))
            throw new Error(`${product.name} has no valid price.`);
        items.push({ product: product._id, quantity, price: variant.price, size: variant.volume });
    }
    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    return { items, subtotal, shippingFee: SHIPPING_FEE, total: subtotal + SHIPPING_FEE };
};
// Confirmation email failures are logged, never fail the order.
const sendConfirmationEmail = async (req, order) => {
    try {
        if (!req.user?.email) {
            console.log('Skipping email send because user or user.email is missing.');
            return;
        }
        // NOTE: auto-login token in email links is removed in Phase 3 (security fixes).
        const autoLoginToken = jsonwebtoken_1.default.sign({ id: req.user._id, role: req.user.role || 'customer' }, process.env.JWT_SECRET || 'secret', { expiresIn: '7d' });
        const orderUrl = (0, emails_1.frontendLink)(`/profile?token=${autoLoginToken}`);
        const mail = (0, emails_1.orderConfirmationEmail)({ customerName: req.user.name, order, orderUrl });
        await (0, sendEmail_1.sendEmail)({ email: req.user.email, subject: mail.subject, message: mail.text, html: mail.html });
        console.log(`Order confirmation email sent for order ${order._id}`);
    }
    catch (emailErr) {
        console.error('Error sending confirmation email:', emailErr);
    }
};
// Only the address fields the schema knows about, as strings.
// Street is optional in the address form but required by the schema: fall back to the city.
const pickAddress = (a) => ({
    street: String(a?.street || a?.city || '').trim(),
    city: String(a?.city ?? '').trim(),
    state: String(a?.state ?? '').trim(),
    zipCode: String(a?.zipCode ?? '').trim(),
    country: String(a?.country ?? 'India').trim(),
});
// Cash on Delivery — saved straight away; paid when delivered.
const placeCodOrder = async (req, res) => {
    try {
        const shippingAddress = pickAddress(req.body.shippingAddress);
        if (Object.values(shippingAddress).some((v) => !v)) {
            return res.status(400).json({ success: false, message: 'Please choose a complete shipping address (city, state, PIN code).' });
        }
        let priced;
        try {
            priced = await priceItems(req.body.items);
        }
        catch (e) {
            return res.status(400).json({ success: false, message: e.message });
        }
        const newOrder = new Order_1.default({
            user: req.user?._id,
            items: priced.items,
            shippingAddress,
            subtotal: priced.subtotal,
            discount: 0,
            shippingFee: priced.shippingFee,
            total: priced.total,
            paymentMethod: 'cod',
            paymentStatus: 'pending',
            orderStatus: 'processing',
        });
        await newOrder.save();
        await newOrder.populate('items.product', 'name images variants');
        await sendConfirmationEmail(req, newOrder);
        res.status(201).json({ success: true, message: 'Order placed with Cash on Delivery', data: newOrder });
    }
    catch (error) {
        console.error('Error placing COD order:', error);
        res.status(500).json({ success: false, message: error.message || 'Error placing order' });
    }
};
exports.placeCodOrder = placeCodOrder;
// Create Order — Only creates a Razorpay order, does NOT save to DB yet
const createOrder = async (req, res) => {
    try {
        if (!isRazorpayConfigured()) {
            console.error('Razorpay keys are missing: set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.');
            return res.status(503).json({ success: false, message: 'Online payment is not available right now. Please try again later.' });
        }
        let priced;
        try {
            priced = await priceItems(req.body.items);
        }
        catch (e) {
            return res.status(400).json({ success: false, message: e.message });
        }
        const razorpayOrder = await razorpayInstance.orders.create({
            amount: Math.round(priced.total * 100),
            currency: "INR",
            receipt: `receipt_order_${Date.now()}`
        });
        // No DB save here — order saved only after payment verified
        res.status(200).json({
            success: true,
            data: {
                razorpayOrder,
                key_id: process.env.RAZORPAY_KEY_ID // Return the key used to generate the order to prevent mismatch
            }
        });
    }
    catch (error) {
        console.error('Error creating order:', error);
        res.status(500).json({ success: false, message: error.message || 'Error creating order' });
    }
};
exports.createOrder = createOrder;
// Verify Payment — Saves order to DB only after payment is confirmed
const verifyPayment = async (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature, items: rawItems, shippingAddress, } = req.body;
        if (!isRazorpayConfigured()) {
            return res.status(503).json({ success: false, message: 'Online payment is not available right now.' });
        }
        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
            return res.status(400).json({ success: false, message: 'Missing payment details.' });
        }
        // 1. The signature proves Razorpay really issued this payment for this order.
        const expectedSign = crypto_1.default
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(`${razorpay_order_id}|${razorpay_payment_id}`)
            .digest("hex");
        const paymentVerified = typeof razorpay_signature === 'string' &&
            razorpay_signature.length === expectedSign.length &&
            crypto_1.default.timingSafeEqual(Buffer.from(razorpay_signature), Buffer.from(expectedSign));
        if (paymentVerified) {
            // 2. Don't save the same payment twice.
            const existing = await Order_1.default.findOne({ razorpayOrderId: razorpay_order_id });
            if (existing) {
                return res.status(200).json({ success: true, message: "Order already placed", data: existing });
            }
            // 3. Re-price the cart from the database and check Razorpay received exactly that amount.
            let priced;
            try {
                priced = await priceItems(rawItems);
            }
            catch (e) {
                return res.status(400).json({ success: false, message: e.message });
            }
            const rzpOrder = await razorpayInstance.orders.fetch(razorpay_order_id);
            if (Number(rzpOrder.amount) !== Math.round(priced.total * 100)) {
                console.error(`Amount mismatch for ${razorpay_order_id}: paid ${rzpOrder.amount}, cart ${priced.total * 100}`);
                return res.status(400).json({ success: false, message: 'Payment amount does not match your cart. Please contact support.' });
            }
            // Payment confirmed —
            const newOrder = new Order_1.default({
                user: req.user?._id,
                items: priced.items,
                shippingAddress,
                subtotal: priced.subtotal,
                discount: 0, // coupons removed; never trust a client-supplied discount
                shippingFee: priced.shippingFee,
                total: priced.total,
                paymentMethod: 'razorpay',
                paymentStatus: 'completed',
                orderStatus: 'processing',
                razorpayOrderId: razorpay_order_id,
                razorpayPaymentId: razorpay_payment_id,
                razorpaySignature: razorpay_signature,
            });
            await newOrder.save();
            await newOrder.populate('items.product', 'name images variants');
            await sendConfirmationEmail(req, newOrder);
            res.status(200).json({
                success: true,
                message: "Payment verified and order placed successfully",
                data: newOrder
            });
        }
        else {
            res.status(400).json({ success: false, message: "Invalid signature. Payment verification failed." });
        }
    }
    catch (error) {
        console.error('Error verifying payment:', error);
        res.status(500).json({ success: false, message: error.message || 'Error verifying payment' });
    }
};
exports.verifyPayment = verifyPayment;
// Get My Orders
const getMyOrders = async (req, res) => {
    try {
        const orders = await Order_1.default.find({ user: req.user?._id })
            .populate('items.product', 'name images')
            .sort({ createdAt: -1 });
        res.status(200).json({ success: true, data: orders });
    }
    catch (error) {
        console.error('Error fetching orders:', error);
        res.status(500).json({ success: false, message: error.message || 'Error fetching orders' });
    }
};
exports.getMyOrders = getMyOrders;
// Admin: Get All Orders
const getAllOrders = async (req, res) => {
    try {
        const orders = await Order_1.default.find()
            .populate('user', 'name email phone')
            .populate('items.product', 'name images variants')
            .sort({ createdAt: -1 });
        res.status(200).json({ success: true, data: orders });
    }
    catch (error) {
        console.error('Error fetching all orders:', error);
        res.status(500).json({ success: false, message: error.message || 'Error fetching all orders' });
    }
};
exports.getAllOrders = getAllOrders;
// Admin: Update Order Status
const updateOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { orderStatus } = req.body;
        if (!['processing', 'shipped', 'delivered', 'cancelled'].includes(orderStatus)) {
            return res.status(400).json({ success: false, message: 'Invalid order status' });
        }
        // COD cash is collected on delivery, so a delivered COD order is paid.
        if (orderStatus === 'delivered') {
            await Order_1.default.updateOne({ _id: id, paymentMethod: 'cod' }, { paymentStatus: 'completed' });
        }
        const order = await Order_1.default.findByIdAndUpdate(id, { orderStatus }, { new: true }).populate('user', 'name email phone')
            .populate('items.product', 'name images variants');
        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }
        // Send Status Update Email
        try {
            const user = order.user;
            if (user && user.email) {
                const autoLoginToken = jsonwebtoken_1.default.sign({ id: user._id, role: user.role || 'customer' }, process.env.JWT_SECRET || 'secret', { expiresIn: '7d' });
                // NOTE: auto-login token in email links is removed in Phase 3 (security fixes).
                const orderUrl = (0, emails_1.frontendLink)(`/profile?token=${autoLoginToken}`);
                const mail = (0, emails_1.orderStatusEmail)({ customerName: user.name, order: order, status: orderStatus, orderUrl });
                await (0, sendEmail_1.sendEmail)({
                    email: user.email,
                    subject: mail.subject,
                    message: mail.text,
                    html: mail.html
                });
            }
            else {
                console.warn(`Skipping email for order ${order._id} because user email is missing.`);
            }
        }
        catch (emailErr) {
            console.error('Error sending status update email:', emailErr);
        }
        res.status(200).json({ success: true, data: order });
    }
    catch (error) {
        console.error('Error updating order status:', error);
        res.status(500).json({ success: false, message: error.message || 'Error updating order status' });
    }
};
exports.updateOrderStatus = updateOrderStatus;
//# sourceMappingURL=paymentController.js.map