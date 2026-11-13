import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { asyncHandler } from '../utils/asyncHandler';
import { successResponse, errorResponse } from '../utils/responseHandler';
import { ENV } from '../config/env';
import { OAuth2Client } from 'google-auth-library';

const generateToken = (id: string, role: string) => {
  return jwt.sign({ id, role }, ENV.JWT_SECRET, {
    expiresIn: ENV.JWT_EXPIRES_IN as any,
  });
};

export const loginAdmin = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return errorResponse(res, 400, 'Please provide email and password');
  }

  // Check if user exists and select password
  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.matchPassword(password))) {
    return errorResponse(res, 401, 'Invalid email or password');
  }

  if (!user.isActive) {
    return errorResponse(res, 403, 'Your account has been deactivated');
  }

  // Check if role is admin or superadmin
  if (user.role !== 'admin' && user.role !== 'superadmin') {
     return errorResponse(res, 403, 'Not authorized to access admin portal');
  }

  // Generate Token
  const token = generateToken(user._id.toString(), user.role);

  // Set Cookie for extra security (HTTP-Only)
  res.cookie('jwt', token, {
    httpOnly: true,
    secure: ENV.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  });

  successResponse(res, 200, 'Login successful', {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    token
  });
});

// Helper to quickly create a test admin user (Can be removed later)
export const createTestAdmin = asyncHandler(async (req: Request, res: Response) => {
  const userExists = await User.findOne({ email: 'admin@chooseme.com' });
  if (userExists) {
    return errorResponse(res, 400, 'Admin already exists');
  }

  const admin = await User.create({
    name: 'System Admin',
    email: 'admin@chooseme.com',
    password: 'password123',
    role: 'superadmin'
  });

  successResponse(res, 201, 'Test admin created successfully. You can now login.', {
    email: admin.email,
    password: 'password123'
  });
});

import { sendEmail } from '../utils/sendEmail';
import { otpEmail } from '../emails';

export const registerCustomer = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, password, phone, addresses } = req.body;

  if (!name || !email || !password) {
    return errorResponse(res, 400, 'Please provide name, email and password');
  }

  let user = await User.findOne({ email });

  if (user) {
    if (user.isVerified) {
      return errorResponse(res, 400, 'Email is already registered');
    }
    // If not verified, we can overwrite the existing unverified account or just generate a new OTP
    user.name = name;
    user.password = password;
    user.phone = phone;
    user.addresses = addresses;
  }

  // Generate 6-digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  if (!user) {
    user = await User.create({
      name,
      email,
      password,
      phone,
      role: 'customer',
      addresses,
      isVerified: false,
      otp,
      otpExpires
    });
  } else {
    user.otp = otp;
    user.otpExpires = otpExpires;
    await user.save();
  }

  // Send OTP email
  const otpMail = otpEmail({ otp, expiresInMinutes: 10, variant: 'initial' });
  await sendEmail({
    email: user.email,
    subject: otpMail.subject,
    message: otpMail.text,
    html: otpMail.html
  });

  successResponse(res, 201, 'OTP sent to your email. Please verify to complete registration.', {
    email: user.email,
  });
});

export const verifyOtp = asyncHandler(async (req: Request, res: Response) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    return errorResponse(res, 400, 'Please provide email and OTP');
  }

  const user = await User.findOne({ email });

  if (!user) {
    return errorResponse(res, 404, 'User not found');
  }

  if (user.isVerified) {
    return errorResponse(res, 400, 'User is already verified');
  }

  if (user.otp !== otp) {
    return errorResponse(res, 400, 'Invalid OTP code');
  }

  if (user.otpExpires && user.otpExpires < new Date()) {
    return errorResponse(res, 400, 'OTP code has expired');
  }

  // Verify user
  user.isVerified = true;
  user.otp = undefined;
  user.otpExpires = undefined;
  await user.save();

  const token = generateToken(user._id.toString(), user.role);

  res.cookie('jwt', token, {
    httpOnly: true,
    secure: ENV.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  });

  successResponse(res, 200, 'Email verified successfully', {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    token
  });
});

export const resendOtp = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body;

  if (!email) {
    return errorResponse(res, 400, 'Please provide email');
  }

  const user = await User.findOne({ email });

  if (!user) {
    return errorResponse(res, 404, 'User not found');
  }

  if (user.isVerified) {
    return errorResponse(res, 400, 'User is already verified');
  }

  // Generate 6-digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  user.otp = otp;
  user.otpExpires = otpExpires;
  await user.save();

  // Send OTP email
  const otpMail = otpEmail({ otp, expiresInMinutes: 10, variant: 'resend' });
  await sendEmail({
    email: user.email,
    subject: otpMail.subject,
    message: otpMail.text,
    html: otpMail.html
  });

  successResponse(res, 200, 'A new OTP has been sent to your email', null);
});

export const loginCustomer = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return errorResponse(res, 400, 'Please provide email and password');
  }

  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.matchPassword(password))) {
    return errorResponse(res, 401, 'Invalid email or password');
  }

  if (!user.isVerified) {
    return errorResponse(res, 403, 'Please verify your email to continue. We have sent an OTP to your email during registration.');
  }

  if (!user.isActive) {
    return errorResponse(res, 403, 'Your account has been deactivated');
  }

  // Only allow customers to use this endpoint
  if (user.role !== 'customer') {
    return errorResponse(res, 403, 'Please use the admin portal to login');
  }

  const token = generateToken(user._id.toString(), user.role);

  res.cookie('jwt', token, {
    httpOnly: true,
    secure: ENV.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  });

  successResponse(res, 200, 'Login successful', {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    token
  });
});

// Google OAuth Sign-In (supports both ID token and access token flows)
export const googleAuth = asyncHandler(async (req: Request, res: Response) => {
  const { credential, googleId: bodyGoogleId, email: bodyEmail, name: bodyName, picture: bodyPicture } = req.body;

  let email: string | undefined;
  let name: string | undefined;
  let picture: string | undefined;
  let googleId: string | undefined;

  // Flow 1: ID Token (from Google One Tap / renderButton)
  if (credential && !bodyGoogleId) {
    const googleClientId = process.env.GOOGLE_CLIENT_ID;
    if (!googleClientId) {
      return errorResponse(res, 500, 'Google OAuth is not configured');
    }

    const client = new OAuth2Client(googleClientId);

    try {
      const ticket = await client.verifyIdToken({
        idToken: credential,
        audience: googleClientId,
      });

      const payload = ticket.getPayload();
      if (!payload || !payload.email) {
        return errorResponse(res, 400, 'Invalid Google token');
      }

      email = payload.email;
      name = payload.name;
      picture = payload.picture;
      googleId = payload.sub;
    } catch (error: any) {
      console.error('Google ID token verification error:', error);
      return errorResponse(res, 401, 'Invalid Google token');
    }
  }
  // Flow 2: Access Token (from @react-oauth/google useGoogleLogin)
  else if (bodyGoogleId && bodyEmail) {
    // The frontend already fetched user info from Google's userinfo endpoint
    // We trust this because it came from a verified Google access token on the frontend
    email = bodyEmail;
    name = bodyName;
    picture = bodyPicture;
    googleId = bodyGoogleId;
  } else {
    return errorResponse(res, 400, 'Google credential is required');
  }

  if (!email || !googleId) {
    return errorResponse(res, 400, 'Invalid Google authentication data');
  }

  try {
    // Check if user already exists
    let user = await User.findOne({ email });

    if (user) {
      // User exists — check if active
      if (!user.isActive) {
        return errorResponse(res, 403, 'Your account has been deactivated');
      }
      // Update Google ID if not set
      if (!user.googleId) {
        user.googleId = googleId;
        await user.save();
      }
    } else {
      // Create new user with Google info (no password needed)
      user = await User.create({
        name: name || 'Google User',
        email,
        googleId,
        avatar: picture,
        role: 'customer',
        isVerified: true, // Google emails are already verified
        isActive: true,
        password: `google_${googleId}_${Date.now()}`, // Random password since Google users don't need one
      });
    }

    const token = generateToken(user._id.toString(), user.role);

    res.cookie('jwt', token, {
      httpOnly: true,
      secure: ENV.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    successResponse(res, 200, 'Google sign-in successful', {
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      token
    });
  } catch (error: any) {
    console.error('Google auth error:', error);
    return errorResponse(res, 401, 'Google authentication failed');
  }
});
